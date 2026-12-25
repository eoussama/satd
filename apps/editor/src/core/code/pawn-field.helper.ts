import type { EditorState as TEditorState, Text } from "@codemirror/state";
import type { DecorationSet, ViewUpdate } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { ICodeMark, ILineRange, IPawnFieldOptions, IPawnFieldView } from "../types/code.type.ts";

import { history, historyKeymap } from "@codemirror/commands";
import { EditorSelection, EditorState, RangeSet, StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, gutter, GutterMarker, keymap, ViewPlugin } from "@codemirror/view";
import { tokenize } from "@satd/pawn";
import { CODE_COLORS, CODE_LINE_HEIGHT } from "../consts/code.const.ts";
import { createCodeField } from "./field.helper.ts";
import { highlightPawn } from "./highlight.helper.ts";



/**
 * @description
 * Tell the field what its lines are marked with
 */
const setMarks = StateEffect.define<ReadonlyArray<ICodeMark>>();

/**
 * @description
 * Tell the field which of its lines are lit
 */
const setLit = StateEffect.define<TNullable<ILineRange>>();

/**
 * @description
 * A mark beside a line: the icon of how much it matters, which says what there is to say once the pointer rests on it
 */
class LineMark extends GutterMarker {
  /**
   * @description
   * How much it matters
   */
  private readonly severity: TSeverity;

  /**
   * @description
   * What there is to say
   */
  private readonly title: string;

  /**
   * @description
   * Draws the icon
   */
  private readonly draw: (severity: TSeverity) => Node;

  /**
   * @description
   * Make the mark of a line
   *
   * @param severity - How much it matters
   * @param title - What there is to say
   * @param draw - Draws the icon
   */
  constructor(severity: TSeverity, title: string, draw: (severity: TSeverity) => Node) {
    super();
    this.severity = severity;
    this.title = title;
    this.draw = draw;
  }

  /**
   * @description
   * Check if another mark looks the same and says the same
   *
   * @param other - The other mark
   * @returns True if it does, false otherwise
   */
  override eq(other: LineMark): boolean {
    return other.severity === this.severity && other.title === this.title;
  }

  /**
   * @description
   * Make the mark
   *
   * @returns The element
   */
  override toDOM(): HTMLElement {
    const mark = document.createElement("span");

    mark.dataset.slot = "code-mark";
    mark.className = "flex items-center";
    mark.style.height = `${CODE_LINE_HEIGHT}px`;
    mark.title = this.title;
    mark.append(this.draw(this.severity));

    return mark;
  }
}

/**
 * @description
 * The look of each kind of piece of code
 */
const TONES = new Map(Object.entries(CODE_COLORS).map(([tone, name]) => [tone, Decoration.mark({ class: name })]));

/**
 * @description
 * The look of a line that is lit
 */
const LIT_LINE = Decoration.line({ class: "bg-primary/20", attributes: { "data-slot": "code-range" } });

/**
 * @description
 * Check if a line starts in the middle of a comment. The lines before it are looked through from the nearest back,
 * up to one that opens a comment or ends one.
 *
 * @param doc - The code
 * @param start - Where the line starts
 * @returns True if it does, false otherwise
 */
function isInComment(doc: Text, start: number): boolean {
  const lines = doc.iterRange(start, 0);

  while (!lines.next().done) {
    const [opened, closed] = [lines.value.lastIndexOf("/*"), lines.value.lastIndexOf("*/")];

    if (opened !== -1 || closed !== -1) {
      return opened > closed && !lines.value.slice(0, opened).includes("//");
    }
  }

  return false;
}

/**
 * @description
 * Color the lines that show, and those alone: a gamemode of 40,000 lines is as quick to type in as a few lines are
 */
const COLORS = ViewPlugin.define((view) => {
  const build = (): DecorationSet => {
    const { doc } = view.state;

    return Decoration.set(view.visibleRanges.flatMap(({ from, to }) => {
      const [start, end] = [doc.lineAt(from).from, doc.lineAt(to).to];
      // The opening of the comment the lines are in the middle of stands before them, and is put back for them to be read right.
      const opening = isInComment(doc, start) ? "/*" : "";
      const text = `${opening}${doc.sliceString(start, end)}`;

      return highlightPawn(text, tokenize(text).tokens).flatMap((span) => {
        const [head, tail] = [Math.max(start, start + span.start - opening.length), start + span.end - opening.length];
        const tone = TONES.get(span.tone);

        return tone === undefined || tail <= head ? [] : [tone.range(head, tail)];
      });
    }), true);
  };

  const plugin = {
    colors: build(),
    update(update: ViewUpdate): void {
      if (update.docChanged || update.viewportChanged) {
        plugin.colors = build();
      }
    },
  };

  return plugin;
}, { decorations: plugin => plugin.colors });

/**
 * @description
 * The lines that are lit. They are of the code they were asked for in, and go out once it is typed on.
 */
const LIT = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update: (value, transaction) => {
    const effect = transaction.effects.find(candidate => candidate.is(setLit));
    const { doc } = transaction.state;

    if (effect === undefined) {
      return transaction.docChanged ? Decoration.none : value;
    }

    const { end, start } = effect.value ?? { start: 0, end: 0 };

    return Decoration.set(Array.from({ length: Math.max(0, Math.min(end, doc.lines) - start) }, (_, index) => LIT_LINE.range(doc.line(start + index + 1).from)));
  },
  provide: field => EditorView.decorations.from(field),
});

/**
 * @description
 * Make the field Pawn code is pasted and typed in, with a history of its own: what is typed is no part of the document before it is imported.
 *
 * @param parent - The element the field goes in
 * @param options - What the field is called, what is told of it, and how a mark is drawn
 * @returns The field
 */
export function attachPawn(parent: HTMLElement, options: IPawnFieldOptions): IPawnFieldView {
  const { drawMark, hint, label, onChange } = options;
  let shown = options.source;
  let marks: ReadonlyArray<ICodeMark> = [];

  /**
   * @description
   * The marks beside the lines, which stay with their lines while the code is typed on and yet to be read again
   */
  const marksField = StateField.define<RangeSet<LineMark>>({
    create: () => RangeSet.empty,
    update: (value, transaction) => {
      const effect = transaction.effects.find(candidate => candidate.is(setMarks));
      const { doc } = transaction.state;

      return effect === undefined
        ? value.map(transaction.changes)
        : RangeSet.of(effect.value.filter(({ line }) => line < doc.lines).map(({ line, severity, title }) => new LineMark(severity, title, drawMark).range(doc.line(line + 1).from)), true);
    },
  });

  const createState = (source: string): TEditorState => EditorState.create({
    doc: source,
    extensions: [
      gutter({ class: "w-5 pl-1.5", markers: view => view.state.field(marksField) }),
      marksField,
      createCodeField({ label, hint, isFirst: true }),
      EditorState.tabSize.of(4),
      history(),
      keymap.of(historyKeymap),
      COLORS,
      LIT,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          shown = update.state.doc.toString();
          onChange(shown);
        }
      }),
    ],
  });

  const view = new EditorView({ parent, state: createState(shown) });

  return {
    update(source: string, found: ReadonlyArray<ICodeMark>): void {
      if (source !== shown) {
        shown = source;
        marks = [];
        view.setState(createState(source));
      }

      if (found !== marks) {
        marks = found;
        view.dispatch({ effects: setMarks.of(found) });
      }
    },

    light(range: TNullable<ILineRange>): void {
      const { doc } = view.state;

      if (range === null || range.start >= doc.lines) {
        view.dispatch({ effects: setLit.of(null) });

        return;
      }

      const [first, last] = [doc.line(range.start + 1), doc.line(Math.min(Math.max(range.end, range.start + 1), doc.lines))];
      const { clientHeight, scrollTop } = view.scrollDOM;
      const shows = view.lineBlockAt(first.from).top >= scrollTop && view.lineBlockAt(last.to).bottom <= scrollTop + clientHeight;

      // Lines that show already stay where they are. Others are brought to the upper part of the field, with some of what is before them.
      view.dispatch({ effects: [setLit.of(range), ...shows ? [] : [EditorView.scrollIntoView(EditorSelection.cursor(first.from), { y: "start", yMargin: clientHeight / 4 })]] });
    },

    focus(): void {
      view.focus();
    },

    dispose(): void {
      view.destroy();
    },
  };
}
