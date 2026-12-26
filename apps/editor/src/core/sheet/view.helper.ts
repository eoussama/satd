import type { TransactionSpec } from "@codemirror/state";
import type { ViewUpdate } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";
import type { ISheetRange } from "@satd/dsl";
import type { TColor } from "@satd/model";

import type { ISheetColorSpot, ISheetFault, ISheetListeners, ISheetReading, ISheetView } from "../types/sheet.type.ts";

import { foldedRanges, unfoldEffect } from "@codemirror/language";
import { Annotation, EditorSelection, EditorState, Transaction } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { subscribeToSettledDocument } from "../../state/stores.helper.ts";
import { createCodeField } from "../code/field.helper.ts";
import { runCommand } from "../commands/command.helper.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { writeColor } from "./color.helper.ts";
import { findChanges } from "./diff.helper.ts";
import { readingField, setFaults, setPicked, setReading } from "./field-state.helper.ts";
import { createSheetField } from "./field.helper.ts";
import { findRuleAt } from "./hint.helper.ts";
import { readIndentUnit } from "./indent.helper.ts";
import { readKnowledge } from "./knowledge.helper.ts";
import { pickFromSheet, settleSheet, typeSheet } from "./sync.helper.ts";



/**
 * @description
 * What a change of the field that comes from elsewhere is marked with, such as one of the canvas or an undo. It is not typed again.
 */
const elsewhere = Annotation.define<boolean>();

/**
 * @description
 * What a change the picker of colors makes is marked with: what tells the colors that are one step of the history from others
 */
const painted = Annotation.define<string>();

/**
 * @description
 * The changes to the browser's own history of typing, which the field has none of, by the command that does the same for the document
 */
const HISTORY_COMMANDS: Readonly<Record<string, typeof ECommand.UNDO | typeof ECommand.REDO>> = { historyUndo: ECommand.UNDO, historyRedo: ECommand.REDO };

/**
 * @description
 * What a change that is part of typing is marked with: letters, a new line, what is taken from the list, and what is taken back.
 * Such changes are one step of the history while they follow each other. What is pasted, moved or cut is a step of its own.
 */
const TYPED = /^(?:input(?:\.type.*|\.complete)?|delete\.(?:backward|forward))$/;

/**
 * @description
 * How far from the bottom of the field the line that is typed is kept as the field gets lower, in CSS pixels
 */
const KEPT_MARGIN = 24;

/**
 * @description
 * What a press or a key can begin in the field, before which the text is to say what the document is
 */
const BEGINNINGS = ["keydown", "beforeinput", "pointerdown", "paste", "drop", "compositionstart"] as const;

/**
 * @description
 * Read the text as it is to be shown: what is typed and yet to be taken, or what the document says
 *
 * @returns The text, and what it says, which is null while it is yet to be read
 */
function readShown(): readonly [source: string, reading: TNullable<ISheetReading>] {
  const { draft, said } = useSheetStore.getState();

  return draft === null ? [said?.reading.source ?? "", said?.reading ?? null] : [draft.source, draft.reading];
}

/**
 * @description
 * Put a field with the text of the document in an element, and keep the two one: what is typed in it is taken as it is typed,
 * and what becomes of the text elsewhere is shown where it changed, with the caret, the scroll and what is folded as they were.
 * The TextDraws of the rules the caret is in are selected, and the rules of what is selected elsewhere are marked and brought into view,
 * without the focus. It is drawn by the editor of code alone, and nothing of it goes through a render of a component.
 *
 * @param parent - The element
 * @param listeners - What is told of the field
 * @returns The field
 */
export function attachSheet(parent: HTMLElement, listeners: ISheetListeners): ISheetView {
  const view = new EditorView({ parent });
  let shown = readShown()[0];
  let { selection: picked } = useDocumentStore.getState();
  let isFresh = false;
  let isOwn = false;
  let spot: TNullable<ISheetColorSpot> = null;
  let begun: TNullable<{ readonly key: string; readonly color: TColor; readonly written: string }> = null;
  let telling: TNullable<ReturnType<typeof setTimeout>> = null;
  let revealing: TNullable<number> = null;
  let lowest = 0;

  /**
   * @description
   * Do something that is heard of as the field's own doing: what it changes elsewhere is not brought back to it
   *
   * @param run - What to do
   */
  const act = (run: () => void): void => {
    isOwn = true;
    run();
    isOwn = false;
  };

  /**
   * @description
   * Tell of what is wrong with the text, under it and in it
   *
   * @param reading - What the text says
   * @param skipped - The line that is being typed, whose problems are told once the typing rests, or null for none
   */
  const tell = (reading: ISheetReading, skipped: TNullable<ISheetRange>): void => {
    const { doc } = view.state;
    const isSkipped = ({ start }: ISheetFault): boolean => skipped !== null && start >= skipped.start && start <= skipped.end;
    const faults = reading.faults.filter(fault => !isSkipped(fault));

    view.dispatch({ effects: setFaults.of(faults), annotations: elsewhere.of(true) });
    listeners.onProblems(faults.map((fault) => {
      const rule = reading.rules[findRuleAt(reading, fault.start)];

      return { ...fault, line: doc.lineAt(fault.start).number, name: rule?.name ?? null };
    }));
  };

  /**
   * @description
   * Keep the line that is typed in view as the field gets lower: a problem in it opens the list under it, over the line itself
   */
  const keepInView = (): void => {
    view.requestMeasure({
      key: "keep-in-view",
      read: () => {
        const { bottom } = view.scrollDOM.getBoundingClientRect();
        const caret = view.coordsAtPos(view.state.selection.main.head);
        const isCovered = caret !== null && caret.bottom > bottom && caret.bottom <= lowest;

        lowest = bottom;

        return isCovered ? caret.bottom - bottom + KEPT_MARGIN : 0;
      },
      write: (distance) => {
        view.scrollDOM.scrollTop += distance;
      },
    });
  };

  /**
   * @description
   * Take what was typed in the field, or that the caret went elsewhere in it
   *
   * @param update - What became of the field
   */
  const onUpdate = (update: ViewUpdate): void => {
    const isElsewhere = update.transactions.some(transaction => transaction.annotation(elsewhere) === true);
    const { from, to } = update.state.selection.main;

    if (update.geometryChanged && view.hasFocus) {
      keepInView();
    }

    if (update.docChanged && spot !== null) {
      spot = { ...spot, start: update.changes.mapPos(spot.start, 1), end: update.changes.mapPos(spot.end, -1) };
    }

    if (isElsewhere || !(update.docChanged || update.selectionSet)) {
      return;
    }

    if (!update.docChanged) {
      act(() => pickFromSheet(from, to));

      return;
    }

    const source = update.state.doc.toString();
    const changed = update.transactions.filter(transaction => transaction.docChanged);
    let [start, end, last] = [Number.POSITIVE_INFINITY, 0, 0];

    update.changes.iterChangedRanges((fromA, toA, _fromB, toB) => {
      [start, end, last] = [Math.min(start, fromA), Math.max(end, toA), Math.max(last, toB)];
    });

    shown = source;
    act(() => typeSheet(source, { start, end, text: source.slice(start, last) }, {
      key: changed.map(transaction => transaction.annotation(painted)).find(key => key !== undefined) ?? null,
      joins: changed.every(transaction => TYPED.test(transaction.annotation(Transaction.userEvent) ?? "")),
      from,
      to,
    }));
  };

  /**
   * @description
   * Make what the field starts with
   *
   * @param source - The text
   * @returns The state of the field
   */
  const createState = (source: string): EditorState => EditorState.create({
    doc: source,
    extensions: [
      createSheetField({
        unit: readIndentUnit(source),
        readKnowledge,
        readLast: () => readShown()[1] ?? useSheetStore.getState().said?.reading ?? null,
        onPick: (_, { color, start, end }, element) => {
          const { bottom, height, left, top, width } = element.getBoundingClientRect();
          const offset = { x: left, y: top };

          spot = { color, start, end };
          listeners.onColor({
            color,
            place: () => {
              const at = spot === null ? null : view.coordsAtPos(spot.start);

              return at === null ? new DOMRect(offset.x, offset.y, width, height) : new DOMRect(at.left, at.top, width, Math.max(height, bottom - top));
            },
          });
        },
      }),
      createCodeField({ label: "Text of the document", description: "Tab indents a line. Escape and then Tab leaves the text. Alt and Enter pick the color of a line.", isSettled: true }),
      EditorView.updateListener.of(onUpdate),
      EditorView.domEventHandlers({
        beforeinput: (event) => {
          const command = HISTORY_COMMANDS[event.inputType];

          if (command !== undefined) {
            runCommand(command);
          }

          return command !== undefined;
        },
        blur: () => {
          settleSheet();

          return false;
        },
      }),
    ],
  });

  /**
   * @description
   * Bring the rule of what was selected first into view, unfolded, unless the caret is in the text and stands where the user put it.
   * That is told a moment later: a press on the canvas or on a layer selects before it takes the focus.
   */
  const reveal = (): void => {
    if (revealing !== null) {
      return;
    }

    revealing = requestAnimationFrame(() => {
      revealing = null;

      const [id] = useDocumentStore.getState().selection;
      const rule = view.state.field(readingField)?.rules.find(candidate => candidate.id === id);
      const effects: Array<NonNullable<TransactionSpec["effects"]>> = [];

      if (rule === undefined || view.hasFocus) {
        return;
      }

      foldedRanges(view.state).between(rule.start, rule.open + 1, (from, to) => {
        effects.push(unfoldEffect.of({ from, to }));
      });

      view.dispatch({
        effects: [...effects, EditorView.scrollIntoView(EditorSelection.range(rule.end, rule.start), { y: "nearest", yMargin: 40 })].flat(),
        annotations: elsewhere.of(true),
      });
    });
  };

  /**
   * @description
   * Show the text as it is now, changed where it changed, and what it says.
   * With the focus in the field the caret goes to what changed last: it is an undo or a redo that did it.
   */
  const onSheet = (): void => {
    const [source, reading] = readShown();
    const { said } = useSheetStore.getState();

    if (said === null) {
      isFresh = true;

      return;
    }

    if (isFresh) {
      // Another project: its text is none of the one that was there, and starts from its first line.
      isFresh = false;
      shown = source;
      view.setState(createState(source));
      view.dispatch({ effects: setPicked.of(new Set(useDocumentStore.getState().selection)), annotations: elsewhere.of(true) });
    }

    const changes = findChanges(shown, source).map(({ end, start, text }) => ({ from: start, to: end, insert: text }));
    const last = changes.at(-1);
    const moves = view.hasFocus && last !== undefined;

    shown = source;
    view.dispatch({
      changes,
      effects: reading === null ? [] : [setReading.of(reading)],
      annotations: elsewhere.of(true),
      ...moves && { selection: { anchor: last.from + last.insert.length + changes.slice(0, -1).reduce((sum, { from, insert, to }) => sum + insert.length - (to - from), 0) }, scrollIntoView: true },
    });

    if (telling !== null) {
      clearTimeout(telling);
      telling = null;
    }

    if (reading === null) {
      return;
    }

    if (!isOwn) {
      tell(reading, null);

      return;
    }

    const line = view.state.doc.lineAt(view.state.selection.main.head);

    tell(reading, { start: line.from, end: line.to });
    telling = setTimeout(() => {
      telling = null;
      tell(reading, null);
    }, SHEET_PAUSE);
  };

  /**
   * @description
   * Mark the rules of what is selected, and bring the first into view when it was selected elsewhere
   */
  const onSelection = (): void => {
    const { selection } = useDocumentStore.getState();

    if (selection === picked) {
      return;
    }

    picked = selection;
    view.dispatch({ effects: setPicked.of(new Set(selection)), annotations: elsewhere.of(true) });

    if (!isOwn) {
      reveal();
    }
  };

  /**
   * @description
   * Have what is being written into the text written, before something is typed in it
   */
  const onBeginning = (): void => {
    settleSheet(false);
  };

  const unsubscribes = [useSheetStore.subscribe(onSheet), subscribeToSettledDocument(onSelection)];

  BEGINNINGS.forEach(event => parent.addEventListener(event, onBeginning, true));
  view.setState(createState(shown));
  view.dispatch({ effects: setPicked.of(new Set(picked)), annotations: elsewhere.of(true) });
  onSheet();
  reveal();

  return {
    goTo({ start, end }: ISheetRange): void {
      const { length } = view.state.doc;
      const range = EditorSelection.range(Math.min(start, length), Math.min(end, length));

      view.dispatch({ selection: range, effects: EditorView.scrollIntoView(range, { y: "center" }) });
      view.focus();
    },

    paint(color: TColor, key: string): void {
      if (spot === null) {
        return;
      }

      const { start, end } = spot;

      // All the colors of a drag are written the way the one it began at was, and that one the very way it was written.
      begun = begun?.key === key ? begun : { key, color: spot.color, written: view.state.sliceDoc(start, end) };

      const insert = color === begun.color ? begun.written : writeColor(color, begun.written);

      view.dispatch({ changes: { from: start, to: end, insert }, annotations: painted.of(key) });
      spot = { color, start, end: start + insert.length };
    },

    endColor(): void {
      spot = null;
      view.focus();
    },

    dispose(): void {
      unsubscribes.forEach(unsubscribe => unsubscribe());
      BEGINNINGS.forEach(event => parent.removeEventListener(event, onBeginning, true));

      if (telling !== null) {
        clearTimeout(telling);
      }

      if (revealing !== null) {
        cancelAnimationFrame(revealing);
      }

      view.destroy();
    },
  };
}
