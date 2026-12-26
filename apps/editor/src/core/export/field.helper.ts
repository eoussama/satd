import type { Extension, Line, Range } from "@codemirror/state";
import type { DecorationSet, Tooltip, ViewUpdate } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";

import type { IScriptFieldOptions, IScriptLines, IScriptPlace } from "../types/script.type.ts";

import { countColumn, EditorState, StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, gutter, showTooltip, ViewPlugin } from "@codemirror/view";
import { createCodeField } from "../code/field.helper.ts";
import { LineMark, PAWN_COLORS } from "../code/pawn-look.helper.ts";
import { CODE_LINE_HEIGHT } from "../consts/code.const.ts";
import { SCRIPT_DESCRIPTION, SCRIPT_EMPTY, SCRIPT_LABEL, SCRIPT_LIGHT, SCRIPT_REFUSAL } from "../consts/script.const.ts";



/*
 * What the editor of code knows of the exported code: that it is read and not typed in, which of its lines are whose,
 * which of them are marked for what is selected, which have just changed, and what is said of them.
 */

/**
 * @description
 * How many characters wide a tab is
 */
const TAB_SIZE = 4;

/**
 * @description
 * A line that has just changed
 */
interface ILitLine {

  /**
   * @description
   * Where it starts
   */
  readonly from: number;

  /**
   * @description
   * How tall it was, in CSS pixels. It gets no lower for as long as it is lit.
   */
  readonly height: number;
}

/**
 * @description
 * Tell the field whose its lines are, and what is said of them
 */
export const setLines = StateEffect.define<IScriptLines>();

/**
 * @description
 * Hand the field the ids of the TextDraws whose lines are marked
 */
export const setMarked = StateEffect.define<ReadonlySet<string>>();

/**
 * @description
 * Light lines that have just changed, until a time of the page
 */
export const lightLines = StateEffect.define<{ readonly lines: ReadonlyArray<ILitLine>; readonly until: number }>();

/**
 * @description
 * Put out the lines whose time has come
 */
export const putOut = StateEffect.define<number>();

/**
 * @description
 * Say at a place of the code that it is not typed in, or nothing anymore
 */
export const setRefusal = StateEffect.define<TNullable<number>>();

/**
 * @description
 * What the field knows of its lines
 */
export const linesField = StateField.define<IScriptLines>({
  create: () => ({ places: [], marks: new Map() }),
  update: (value, transaction) => transaction.effects.find(effect => effect.is(setLines))?.value ?? value,
});

/**
 * @description
 * The ids of the TextDraws whose lines are marked
 */
export const markedField = StateField.define<ReadonlySet<string>>({
  create: () => new Set(),
  update: (value, transaction) => transaction.effects.find(effect => effect.is(setMarked))?.value ?? value,
});

/**
 * @description
 * Find the TextDraw a line of the code is of
 *
 * @param places - The lines of each TextDraw, in the order of the code
 * @param line - The line, counted from 0
 * @returns The lines of the TextDraw with its id, or null for a line of none, such as a declaration
 */
export function findPlace(places: ReadonlyArray<IScriptPlace>, line: number): TNullable<IScriptPlace> {
  let [low, high] = [0, places.length - 1];

  while (low <= high) {
    const middle = (low + high) >> 1;
    const place = places[middle];

    if (place === undefined || line < place.start) {
      high = middle - 1;
    }
    else if (line >= place.end) {
      low = middle + 1;
    }
    else {
      return place;
    }
  }

  return null;
}

/**
 * @description
 * List the lines of the code that show, with a few around them
 *
 * @param view - The field
 * @returns The lines, in their order
 */
function listShownLines(view: EditorView): Array<Line> {
  const { doc } = view.state;
  const lines = new Map<number, Line>();

  for (const { from, to } of view.visibleRanges) {
    for (let line = doc.lineAt(from); ; line = doc.line(line.number + 1)) {
      lines.set(line.number, line);

      if (line.to >= to) {
        break;
      }
    }
  }

  return [...lines.values()];
}

/**
 * @description
 * What a line starts with is held together with the letter after it, or a call that is as long as a row would leave a blank row over it
 */
const INDENT = Decoration.mark({ class: "cm-indent" });

/**
 * @description
 * Have the rows of a line that is indented, as those in a function are, start to the right of where the line does.
 * They do so by the width of a tab, since a tab goes to a multiple of it from where the rows start.
 */
const INDENTED = ViewPlugin.define((view) => {
  const build = (): DecorationSet => Decoration.set(listShownLines(view).flatMap(({ from, text }): Array<Range<Decoration>> => {
    const start = text.search(/\S/);

    if (start < 1) {
      return [];
    }

    const width = countColumn(text.slice(0, start), TAB_SIZE) + TAB_SIZE;

    return [
      Decoration.line({ attributes: { style: `padding-left: calc(6px + ${width}ch); text-indent: -${width}ch` } }).range(from),
      INDENT.range(from, from + start + 1),
    ];
  }));

  const plugin = {
    lines: build(),
    update(update: ViewUpdate): void {
      if (update.docChanged || update.viewportChanged) {
        plugin.lines = build();
      }
    },
  };

  return plugin;
}, { decorations: plugin => plugin.lines });

/**
 * @description
 * The look of a line of a TextDraw that is marked
 */
const MARKED_LINE = Decoration.line({ class: "cm-picked" });

/**
 * @description
 * Mark the lines that show of the TextDraws that are to be marked, and those alone: all of a script can be selected
 */
const MARKED = ViewPlugin.define((view) => {
  const build = (): DecorationSet => {
    const { places } = view.state.field(linesField);
    const marked = view.state.field(markedField);
    const lines = marked.size === 0 ? [] : listShownLines(view).filter(({ number }) => marked.has(findPlace(places, number - 1)?.id ?? ""));

    return Decoration.set(lines.map(({ from }) => MARKED_LINE.range(from)));
  };

  const plugin = {
    lines: build(),
    update(update: ViewUpdate): void {
      const isTold = [linesField, markedField].some(field => update.startState.field<unknown>(field) !== update.state.field<unknown>(field));

      if (update.docChanged || update.viewportChanged || isTold) {
        plugin.lines = build();
      }
    },
  };

  return plugin;
}, { decorations: plugin => plugin.lines });

/**
 * @description
 * The two names one light goes by. A line that changes again while it is lit takes the other one, which starts the light anew:
 * it stays as bright for as long as the line goes on changing, and goes out once.
 */
const LIGHTS = ["cm-lit", "cm-lit-again"] as const;

/**
 * @description
 * The lines that have just changed. One that takes more than a row keeps its height while it is lit,
 * so that the lines under it hold still as a number in it gets a digit more and less.
 */
export const litField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update: (value, transaction) => {
    let lit = value.map(transaction.changes);

    for (const effect of transaction.effects) {
      if (effect.is(lightLines)) {
        const { lines, until } = effect.value;
        const names = new Map(lines.map(({ from }) => [from, LIGHTS[0] as string]));

        lit.between(0, transaction.newDoc.length, (from, _, line) => {
          if (names.has(from) && line.spec.class === LIGHTS[0]) {
            names.set(from, LIGHTS[1]);
          }
        });

        lit = lit.update({
          filter: from => !names.has(from),
          add: lines.map(({ from, height }) => Decoration.line({
            class: names.get(from),
            until,
            ...height > CODE_LINE_HEIGHT && { attributes: { style: `min-height: ${height}px` } },
          }).range(from)),
          sort: true,
        });
      }

      if (effect.is(putOut)) {
        lit = lit.update({ filter: (_from, _to, line) => line.spec.until > effect.value });
      }
    }

    return lit;
  },
  provide: field => EditorView.decorations.from(field),
});

/**
 * @description
 * Make what says that the code is not typed in
 *
 * @returns The element, in the frame of a tooltip
 */
function createRefusal(): { readonly dom: HTMLElement } {
  const dom = document.createElement("div");

  dom.className = "cm-refusal";
  dom.textContent = SCRIPT_REFUSAL;

  return { dom };
}

/**
 * @description
 * What is said where something was typed, until the caret goes elsewhere
 */
export const refusalField = StateField.define<TNullable<Tooltip>>({
  create: () => null,
  update: (value, transaction) => {
    const effect = transaction.effects.find(candidate => candidate.is(setRefusal));

    if (effect !== undefined) {
      return effect.value === null ? null : { pos: effect.value, above: true, create: createRefusal };
    }

    return value === null || transaction.selection !== undefined ? null : { ...value, pos: transaction.changes.mapPos(value.pos) };
  },
  provide: field => showTooltip.from(field),
});

/**
 * @description
 * What the exported code looks like beyond any other code. What does not fit on a row goes on in the next, a little to the right:
 * the values stand at the end of a line, and are what is looked at.
 */
const LOOK = EditorView.theme({
  // A blank between two rows is left at the end of the first, where it would take a row of its own in a narrow panel.
  ".cm-line": { padding: "0 8px 0 calc(6px + 2ch)", textIndent: "-2ch", whiteSpace: "pre-wrap" },
  ".cm-indent": { whiteSpace: "pre" },
  ".cm-placeholder": { textIndent: "0" },
  ".cm-lit": { animation: `satd-lit ${SCRIPT_LIGHT}ms linear` },
  ".cm-lit-again": { animation: `satd-lit-again ${SCRIPT_LIGHT}ms linear` },
  "@keyframes satd-lit": { "from, 50%": { backgroundColor: "color-mix(in srgb, var(--primary) 26%, transparent)" } },
  "@keyframes satd-lit-again": { "from, 50%": { backgroundColor: "color-mix(in srgb, var(--primary) 26%, transparent)" } },
  ".cm-refusal": { maxWidth: "260px", padding: "6px 10px", fontFamily: "var(--font-sans)", fontSize: "12px", lineHeight: "16px", textWrap: "pretty" },
});

/**
 * @description
 * Make what a field knows of the exported code
 *
 * @param options - How a mark is drawn
 * @returns What to make the field with
 */
export function createScriptField(options: Pick<IScriptFieldOptions, "drawMark">): Extension {
  const { drawMark } = options;

  return [
    LOOK,
    EditorState.readOnly.of(true),
    EditorState.tabSize.of(TAB_SIZE),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ inputmode: "none" }),
    // Control or Command adds to what is selected on the canvas, and not a second caret, which is of no use where nothing is typed.
    EditorView.clickAddsSelectionRange.of(() => false),
    linesField,
    markedField,
    gutter({
      class: "w-5 pl-1.5",
      lineMarker: (view, { from }) => {
        const { marks } = view.state.field(linesField);
        const mark = marks.size === 0 ? undefined : marks.get(view.state.doc.lineAt(from).number - 1);

        return mark === undefined ? null : new LineMark(mark.severity, mark.title, drawMark);
      },
      lineMarkerChange: update => update.startState.field(linesField).marks !== update.state.field(linesField).marks,
    }),
    createCodeField({ label: SCRIPT_LABEL, description: SCRIPT_DESCRIPTION, hint: SCRIPT_EMPTY, isSettled: true }),
    PAWN_COLORS,
    INDENTED,
    MARKED,
    litField,
    refusalField,
  ];
}
