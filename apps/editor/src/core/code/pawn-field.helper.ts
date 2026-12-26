import type { EditorState as TEditorState } from "@codemirror/state";
import type { DecorationSet } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";

import type { ICodeMark, ILineRange, IPawnFieldOptions, IPawnFieldView } from "../types/code.type.ts";

import { history, historyKeymap } from "@codemirror/commands";
import { EditorSelection, EditorState, RangeSet, StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, gutter, keymap } from "@codemirror/view";
import { toPlainScript } from "../character/code.helper.ts";
import { toUnfenced } from "../character/fence.helper.ts";
import { toPlainText } from "../character/plain.helper.ts";
import { createCodeField } from "./field.helper.ts";
import { LineMark, PAWN_COLORS } from "./pawn-look.helper.ts";
import { createPlainInput } from "./plain.helper.ts";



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
 * The look of a line that is lit
 */
const LIT_LINE = Decoration.line({ class: "bg-tint/20", attributes: { "data-slot": "code-range" } });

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
  const { caret, drawMark, hint, label, onChange } = options;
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

  const createState = (source: string, at: number = 0): TEditorState => EditorState.create({
    doc: source,
    selection: EditorSelection.cursor(Math.min(at, source.length)),
    extensions: [
      gutter({ class: "w-5 pl-1.5", markers: view => view.state.field(marksField) }),
      marksField,
      createPlainInput({ toTyped: toPlainText, toPasted: text => toPlainScript(toUnfenced(text)) }),
      createCodeField({ label, hint, isFirst: true }),
      EditorState.tabSize.of(4),
      history(),
      keymap.of(historyKeymap),
      PAWN_COLORS,
      LIT,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          shown = update.state.doc.toString();
          onChange(shown);
        }
      }),
    ],
  });

  const state = createState(shown, caret);
  const view = new EditorView({ parent, state, ...caret > 0 && { scrollTo: EditorView.scrollIntoView(state.selection.main) } });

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
