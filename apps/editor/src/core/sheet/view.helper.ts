import type { StateEffect, TransactionSpec } from "@codemirror/state";
import type { ViewUpdate } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";
import type { ISheetRange } from "@satd/dsl";
import type { TColor } from "@satd/model";

import type { ISheetColorSpot, ISheetFault, ISheetListeners, ISheetReading, ISheetView } from "../types/sheet.type.ts";

import { foldedRanges, foldEffect, unfoldEffect } from "@codemirror/language";
import { Annotation, ChangeSet, EditorSelection, EditorState, Transaction } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { subscribeToSettledDocument } from "../../state/stores.helper.ts";
import { createCodeField } from "../code/field.helper.ts";
import { runCommand } from "../commands/command.helper.ts";
import { SHEET_PAUSE } from "../consts/sheet.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { keepWithTab } from "../tabs/keeper.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { getAltName } from "../utils/key-name.ts";
import { writeColor } from "./color.helper.ts";
import { findChanges } from "./diff.helper.ts";
import { readingField, setFaults, setPicked, setReading } from "./field-state.helper.ts";
import { createSheetField } from "./field.helper.ts";
import { findRuleAt } from "./hint.helper.ts";
import { readIndentUnit } from "./indent.helper.ts";
import { readKnowledge } from "./knowledge.helper.ts";
import { isTraveled, leaveSheet, pickFromSheet, settleSheet, shareLeft, typeSheet } from "./sync.helper.ts";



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
 * How far from the edge of the field what is brought into view is kept, in CSS pixels: from the bottom for the line that is typed as the field gets lower,
 * and from the top for the first line of another project, which has some room over it
 */
const KEPT_MARGIN = 24;

/**
 * @description
 * What a press or a key can begin in the field, before which the text is to say what the document is
 */
const BEGINNINGS = ["keydown", "beforeinput", "pointerdown", "paste", "drop", "compositionstart"] as const;

/**
 * @description
 * Where a field was with the text of a project as that was left
 */
interface ISheetFieldPlace {

  /**
   * @description
   * The field it was in, which is another one once the panel was closed and opened again
   */
  readonly view: EditorView;

  /**
   * @description
   * What the field held: the text, the caret and what is folded
   */
  readonly state: EditorState;

  /**
   * @description
   * Where it was scrolled to
   */
  readonly scroll: StateEffect<unknown>;
}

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
 * Find where the caret was when the last field of the text went away, in what became of the text since
 *
 * @param source - The text as it is now
 * @returns The place, or null when nobody has put the caret anywhere in it
 */
function findCaret(source: string): TNullable<ReturnType<typeof EditorSelection.range>> {
  const { caret } = useSheetStore.getState();

  if (caret === null) {
    return null;
  }

  const changes = ChangeSet.of(findChanges(caret.source, source).map(({ end, start, text }) => ({ from: start, to: end, insert: text })), caret.source.length);

  return EditorSelection.range(changes.mapPos(caret.anchor), changes.mapPos(caret.head));
}

/**
 * @description
 * Put a field with the text of the document in an element, and keep the two one: what is typed in it is taken as it is typed,
 * and what becomes of the text elsewhere is shown where it changed, with the caret, the scroll and what is folded as they were.
 * The TextDraws of the rules the caret is in are selected, and the rules of what is selected elsewhere are marked and brought into view,
 * without the focus. The text of a project that is gone back to is there with its caret, its folds and its scroll as they were left.
 * It is drawn by the editor of code alone, and nothing of it goes through a render of a component.
 * The caret starts where it was in the last field. One that is asked to take the keys has it there, or at the end of the text where it was nowhere yet,
 * with what was typed for it meanwhile.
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
  let place: TNullable<ISheetFieldPlace> = null;
  let isOwn = false;
  let spot: TNullable<ISheetColorSpot> = null;
  let begun: TNullable<{ readonly key: string; readonly color: TColor; readonly written: string }> = null;
  let telling: TNullable<ReturnType<typeof setTimeout>> = null;
  let revealing: TNullable<number> = null;
  let lowest = 0;
  let isPlaced = false;
  let waiting: TNullable<number> = null;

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
   * Keep the line that is typed in view as the field gets lower: a problem in it opens the list under it, over the line itself.
   * The field is watched for that here, as its editor of code hears nothing of a size that changes right after a letter.
   */
  const heights = new ResizeObserver(() => {
    const { bottom } = view.scrollDOM.getBoundingClientRect();
    const caret = view.hasFocus ? view.coordsAtPos(view.state.selection.main.head) : null;
    const isCovered = caret !== null && caret.bottom > bottom && caret.bottom <= lowest;

    lowest = bottom;

    if (isCovered) {
      view.scrollDOM.scrollTop += caret.bottom - bottom + KEPT_MARGIN;
    }
  });

  /**
   * @description
   * Take what was typed in the field, or that the caret went elsewhere in it
   *
   * @param update - What became of the field
   */
  const onUpdate = (update: ViewUpdate): void => {
    const isElsewhere = update.transactions.some(transaction => transaction.annotation(elsewhere) === true);
    const { from, to } = update.state.selection.main;

    if (update.docChanged && spot !== null) {
      spot = { ...spot, start: update.changes.mapPos(spot.start, 1), end: update.changes.mapPos(spot.end, -1) };
    }

    if (isElsewhere || !(update.docChanged || update.selectionSet)) {
      return;
    }

    isPlaced = true;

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
      createCodeField({ label: "Text of the document", description: `Tab indents a line. Escape and then Tab leaves the text. ${getAltName()} and Enter pick the color of a line.`, isSettled: true }),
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
          leaveSheet();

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
   * Take the keys, once there is a text, if the field was asked to: with the caret where it was, or at the end of the text.
   * What was typed for the field before it was there is typed there then, and the caret is where it was in that.
   * Where the keys went elsewhere meanwhile they stay there.
   */
  const takeKeys = (): void => {
    if (useSheetStore.getState().asked === null || useSheetStore.getState().said === null) {
      return;
    }

    // The tab of the code still shows, and gives way to this one with the next picture.
    if (parent.closest("[hidden]") !== null) {
      waiting ??= requestAnimationFrame(() => {
        waiting = null;
        takeKeys();
      });

      return;
    }

    // What was done on the canvas just before is written first. Written once the field has the focus, it would take the caret with it.
    settleSheet(false);

    const { answer, asked, behind, isLeft } = useSheetStore.getState();

    // The keys were taken as that was written.
    if (asked === null) {
      return;
    }

    const caret = findCaret(view.state.doc.toString()) ?? EditorSelection.cursor(view.state.doc.length);

    answer();
    view.dispatch({ selection: caret, effects: EditorView.scrollIntoView(caret, { y: "nearest", yMargin: KEPT_MARGIN }), annotations: elsewhere.of(true) });

    if (asked !== "") {
      view.dispatch({ ...view.state.replaceSelection(asked), scrollIntoView: true, userEvent: "input.type" });
      view.dispatch({ selection: EditorSelection.cursor(view.state.selection.main.head - behind) });
    }

    if (!isLeft) {
      view.focus();
    }
  };

  /**
   * @description
   * Show the text as it is now, changed where it changed, and what it says. That of another project takes the place of the one before.
   * With the focus in the field the caret goes to what changed last where an undo or a redo did it.
   */
  const onSheet = (): void => {
    const [source, reading] = readShown();
    const { said } = useSheetStore.getState();

    if (said === null) {
      isFresh = true;

      return;
    }

    if (isFresh) {
      // Another project: its text is none of the one that was there, and starts from its first line unless it was here before.
      const was = place?.state.doc.toString() === source ? place : null;

      isFresh = false;
      place = null;
      shown = source;
      view.setState(was?.view === view ? was.state : createState(source));

      if (was !== null && was.view !== view) {
        const folds: Array<StateEffect<unknown>> = [];

        foldedRanges(was.state).between(0, source.length, (from, to) => {
          folds.push(foldEffect.of({ from, to }));
        });
        view.dispatch({ selection: was.state.selection, effects: folds, annotations: elsewhere.of(true) });
      }

      view.dispatch({ effects: [setPicked.of(new Set(useDocumentStore.getState().selection)), was?.scroll ?? EditorView.scrollIntoView(0, { y: "start", yMargin: KEPT_MARGIN })], annotations: elsewhere.of(true) });
    }

    const changes = findChanges(shown, source).map(({ end, start, text }) => ({ from: start, to: end, insert: text }));
    const last = changes.at(-1);
    const moves = view.hasFocus && last !== undefined && isTraveled();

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
      takeKeys();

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

  heights.observe(view.scrollDOM);

  const unsubscribes = [
    useSheetStore.subscribe(onceChanged(onSheet)),
    subscribeToSettledDocument(onSelection),
    keepWithTab<ISheetFieldPlace>("sheet-field", {
      read: () => ({ view, state: view.state, scroll: view.scrollSnapshot() }),
      take: (kept) => {
        // What is selected in the other project was selected there before, and is not brought into view.
        ({ selection: picked } = useDocumentStore.getState());
        spot = null;
        begun = null;
        isFresh = true;
        place = kept;
      },
    }),
  ];

  BEGINNINGS.forEach(event => parent.addEventListener(event, onBeginning, true));
  view.setState(createState(shown));
  view.dispatch({ effects: setPicked.of(new Set(picked)), selection: findCaret(shown) ?? undefined, annotations: elsewhere.of(true) });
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

      // It goes along with what becomes of the text, which can be more than the color, as that this is a copy's own now.
      spot = { color, start, end };
      view.dispatch({ changes: { from: start, to: end, insert }, annotations: painted.of(key) });
    },

    endColor(): void {
      spot = null;
      view.focus();
      shareLeft(view.state.selection.main.head);
    },

    dispose(): void {
      if (isPlaced) {
        const { anchor, head } = view.state.selection.main;

        useSheetStore.getState().leave({ source: view.state.doc.toString(), anchor, head });
      }

      unsubscribes.forEach(unsubscribe => unsubscribe());
      BEGINNINGS.forEach(event => parent.removeEventListener(event, onBeginning, true));

      if (telling !== null) {
        clearTimeout(telling);
      }

      if (revealing !== null) {
        cancelAnimationFrame(revealing);
      }

      if (waiting !== null) {
        cancelAnimationFrame(waiting);
      }

      heights.disconnect();
      view.destroy();
    },
  };
}
