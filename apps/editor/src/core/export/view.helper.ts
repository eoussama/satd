import type { StateEffect } from "@codemirror/state";
import type { ViewUpdate } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";

import type { ICodeMark } from "../types/code.type.ts";
import type { ILiveScript, IScriptFieldOptions, IScriptFieldView, IScriptLines, IScriptPlace } from "../types/script.type.ts";

import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { useScriptStore } from "../../state/script.state.ts";
import { readSettledDocument, subscribeToSettledDocument } from "../../state/stores.helper.ts";
import { findLineChanges } from "../code/lines.helper.ts";
import { mergeMarks } from "../code/note.helper.ts";
import { SCRIPT_LIGHT, SCRIPT_REFUSAL, SCRIPT_REFUSAL_TIME } from "../consts/script.const.ts";
import { pickTextDraw } from "../layers/pick.helper.ts";
import { keepWithTab } from "../tabs/keeper.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { asksForMenu } from "../utils/menu.ts";
import { createScriptField, findPlace, lightLines, linesField, litField, putOut, refusalField, setLines, setMarked, setRefusal } from "./field.helper.ts";
import { isScriptCurrent } from "./live.helper.ts";



/**
 * @description
 * Where a field was with the code of a project as that was left
 */
interface IScriptFieldPlace {

  /**
   * @description
   * The code it showed
   */
  readonly code: string;

  /**
   * @description
   * What was selected in it
   */
  readonly selection: EditorSelection;

  /**
   * @description
   * Where it was scrolled to
   */
  readonly scroll: StateEffect<unknown>;
}

/**
 * @description
 * How far from the edges of the field the lines that are brought into view are kept, in CSS pixels
 */
const MARGIN = 40;

/**
 * @description
 * What a field shows until it is handed a script
 */
const NOTHING: IScriptLines = { places: [], marks: new Map() };

/**
 * @description
 * Write a script the way a field holds it, with a line feed at the end of each line
 *
 * @param code - The code
 * @returns The code as it is shown
 */
function toShown(code: string): string {
  return code.replaceAll(/\r\n?/g, "\n");
}

/**
 * @description
 * Tell a field whose the lines of a script are, and what is said of them
 *
 * @param script - The script
 * @returns What the field is to know
 */
function toLines(script: ILiveScript): IScriptLines {
  const places = Array.from(script.places, ([id, { end, start }]): IScriptPlace => ({ id, start, end }));
  const marks = script.issues.flatMap(({ message, severity, textdrawId }): Array<ICodeMark> => {
    const place = script.places.get(textdrawId ?? "");

    return place === undefined ? [] : [{ line: place.start, severity, title: message }];
  });

  return { places, marks: marks.length === 0 ? NOTHING.marks : new Map(mergeMarks(marks).map(mark => [mark.line, mark])) };
}

/**
 * @description
 * Put a field with the exported code in an element, for as long as the store has the code. It is read, searched and copied there, and not typed in:
 * what is typed is answered with where the code can be changed. Only the lines that differ are written anew, and lit for a moment,
 * so that the scroll, what is selected in the code and the search stay where they are.
 * It draws itself, and nothing of it goes through a render of a component.
 *
 * @param parent - The element
 * @param options - Whether it selects, and how a mark is drawn
 * @returns The field
 */
export function attachScript(parent: HTMLElement, options: IScriptFieldOptions): IScriptFieldView {
  const { drawMark, selects } = options;
  const view = new EditorView({ parent });
  let shown: TNullable<ILiveScript> = null;
  let source = "";
  let pointed: TNullable<string> = null;
  let picked: ReadonlyArray<string> = [];
  let isAway = true;
  let isOwn = false;
  let wanted: TNullable<string> = null;
  let revealing: TNullable<number> = null;
  let place: TNullable<IScriptFieldPlace> = null;
  let light: TNullable<ReturnType<typeof setTimeout>> = null;
  let refusal: TNullable<ReturnType<typeof setTimeout>> = null;

  /**
   * @description
   * Check if the code and the canvas have one selection now. Where only what is selected is written there is nothing to tell apart in the code,
   * and a click that selected one of several would take the others out of it.
   *
   * @returns True if they do, false otherwise
   */
  const isSelecting = (): boolean => selects && (shown === null || shown.picked === null);

  /**
   * @description
   * Mark the lines of what is selected, or of what was gone to
   *
   * @returns What to tell the field
   */
  const mark = (): StateEffect<ReadonlySet<string>> => setMarked.of(new Set(isSelecting() ? picked : pointed === null ? [] : [pointed]));

  /**
   * @description
   * Take what is said at the caret away
   */
  const hush = (): void => {
    if (view.state.field(refusalField) !== null) {
      view.dispatch({ effects: setRefusal.of(null) });
    }
  };

  /**
   * @description
   * Say at the caret that the code is not typed in, for a moment
   */
  const refuse = (): void => {
    if (refusal !== null) {
      clearTimeout(refusal);
    }

    if (view.state.field(refusalField) === null) {
      view.dispatch({ effects: [setRefusal.of(view.state.selection.main.head), EditorView.announce.of(SCRIPT_REFUSAL)] });
    }

    refusal = setTimeout(() => {
      refusal = null;
      hush();
    }, SCRIPT_REFUSAL_TIME);
  };

  /**
   * @description
   * Select the TextDraw a line is of, which is the field's own doing and moves nothing in it. A line of none changes nothing.
   *
   * @param line - The line, counted from 0
   * @param mode - What the keys held with the click ask for
   * @param mode.range - Whether everything from what was picked before is
   * @param mode.toggle - Whether it is added to what is selected, or taken out
   */
  const pick = (line: number, mode: { readonly range: boolean; readonly toggle: boolean }): void => {
    const place = findPlace(view.state.field(linesField).places, line);

    if (place !== null && isSelecting()) {
      isOwn = true;
      pickTextDraw(place.id, mode);
      isOwn = false;
    }
  };

  /**
   * @description
   * Select the TextDraw the keyboard takes the caret to. A stretch of code that is selected is there to be copied, and selects none.
   *
   * @param update - What became of the field
   */
  const onUpdate = (update: ViewUpdate): void => {
    const { main } = update.state.selection;
    const isKeyed = update.selectionSet && update.transactions.some(transaction => transaction.isUserEvent("select") && !transaction.isUserEvent("select.pointer"));

    if (isKeyed && main.empty) {
      pick(update.state.doc.lineAt(main.head).number - 1, { range: false, toggle: false });
    }
  };

  /**
   * @description
   * Bring lines into view, unless they are there already
   *
   * @param id - The id of the TextDraw they are of
   * @returns Whether the code has the TextDraw
   */
  const show = (id: string): boolean => {
    const { doc } = view.state;
    const place = view.state.field(linesField).places.find(candidate => candidate.id === id);

    if (place !== undefined) {
      const range = EditorSelection.range(doc.line(Math.min(place.end, doc.lines)).to, doc.line(place.start + 1).from);

      view.dispatch({ effects: EditorView.scrollIntoView(range, { y: "nearest", yMargin: MARGIN }) });
      // Far away in thousands of lines the editor of code gives up on the way, before it has the measure of the lines around. Asked again it gets there.
      requestAnimationFrame(() => requestAnimationFrame(() => view.requestMeasure()));
    }

    return place !== undefined;
  };

  /**
   * @description
   * Bring the lines of the TextDraw that is wanted into view, once the code has them: one that is new is written a moment after it is selected.
   * It stays wanted for as long as other code is on its way, in which its lines can stand elsewhere, as after an option changed.
   */
  const reveal = (): void => {
    revealing ??= requestAnimationFrame(() => {
      revealing = null;

      if (wanted !== null && !isAway && show(wanted) && isScriptCurrent()) {
        wanted = null;
      }
    });
  };

  /**
   * @description
   * Show the code as it was written last
   */
  const onScript = (): void => {
    const { script } = useScriptStore.getState();

    if (script === shown || script === null) {
      // It shows nowhere for now, as behind another tab. What changes meanwhile is not lit once it is back.
      isAway = script === null;

      return;
    }

    const isOther = shown?.project !== script.project || shown.picked !== script.picked;
    const next = toShown(script.code);

    shown = script;

    if (isOther) {
      // The code of a project that is gone back to shows where it was left, while it is what it was.
      const was = place?.code === next ? place : null;

      pointed = null;
      place = null;
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: next },
        selection: was?.selection ?? { anchor: 0 },
        effects: [setLines.of(toLines(script)), mark(), putOut.of(Number.POSITIVE_INFINITY), was?.scroll ?? EditorView.scrollIntoView(0)],
      });
    }
    else {
      const { changes, lines } = findLineChanges(source, next);
      const set = view.state.changes(changes.map(({ end, start, text }) => ({ from: start, to: end, insert: text })));
      const doc = set.apply(view.state.doc);
      const { from, to } = view.viewport;
      const [top, bottom] = [set.mapPos(from, -1), set.mapPos(to, 1)];
      const heights = new Map(changes.filter(({ end, start }) => end >= from && start <= to).map(({ start }) => {
        const block = view.lineBlockAt(start);

        return [set.mapPos(block.from, 1), block.height];
      }));
      const changed = lines.map(line => doc.line(line + 1).from).filter(start => start >= top && start <= bottom);

      view.dispatch({
        changes: set,
        effects: [
          setLines.of(toLines(script)),
          ...isAway || changed.length === 0 ? [] : [lightLines.of({ lines: changed.map(start => ({ from: start, height: heights.get(start) ?? 0 })), until: performance.now() + SCRIPT_LIGHT })],
        ],
      });

      if (!isAway && changed.length > 0) {
        light ??= setTimeout(onLight, SCRIPT_LIGHT);
      }
    }

    [source, isAway] = [next, false];

    if (wanted !== null) {
      reveal();
    }
  };

  /**
   * @description
   * Let go of the lines whose light has gone out, and look again later for as long as there are others
   */
  function onLight(): void {
    const now = performance.now();

    light = null;
    view.dispatch({ effects: putOut.of(now) });

    if (view.state.field(litField).size > 0) {
      light = setTimeout(onLight, SCRIPT_LIGHT / 2);
    }
  }

  /**
   * @description
   * Mark the lines of what is selected, and bring those of the first TextDraw that was not before into view when it was selected elsewhere
   */
  const onSelection = (): void => {
    const { selection } = readSettledDocument();
    const before = new Set(picked);

    if (selection === picked) {
      return;
    }

    picked = selection;
    wanted = isOwn ? null : selection.find(id => !before.has(id)) ?? null;

    if (isSelecting()) {
      view.dispatch({ effects: mark() });
    }

    if (wanted !== null) {
      reveal();
    }
  };

  view.setState(EditorState.create({
    extensions: [
      createScriptField({ drawMark }),
      EditorView.updateListener.of(onUpdate),
      // What is copied by hand has the ends of its lines as the options ask for them.
      EditorView.clipboardOutputFilter.of(text => shown === null ? text : text.replaceAll("\n", shown.settings.pawn.lineEnding)),
      EditorView.domEventHandlers({
        mousedown: (event) => {
          const line = event.button === 0 && !asksForMenu(event) && event.target instanceof Element ? event.target.closest(".cm-line") : null;

          if (line !== null) {
            pick(view.state.doc.lineAt(view.posAtDOM(line)).number - 1, { range: event.shiftKey, toggle: event.ctrlKey || event.metaKey });
          }

          return false;
        },
        beforeinput: () => {
          refuse();

          return true;
        },
        paste: () => {
          refuse();

          return true;
        },
        cut: () => {
          // What is selected is copied, and stays.
          refuse();

          return false;
        },
        keydown: ({ key }) => {
          if (key === "Escape") {
            hush();
          }

          return false;
        },
        blur: () => {
          hush();

          return false;
        },
      }),
    ],
  }));

  const told = onceChanged(onScript);
  const unsubscribes = [
    useScriptStore.subscribe((state, previous) => state.script !== previous.script && told()),
    // The field beside the canvas goes from project to project. The one of the dialog is closed before that.
    ...selects
      ? [subscribeToSettledDocument(onSelection), keepWithTab<IScriptFieldPlace>("script-field", {
          read: () => ({ code: source, selection: view.state.selection, scroll: view.scrollSnapshot() }),
          take: (kept) => {
            // What is selected in the other project was selected there before, and is not brought into view.
            picked = readSettledDocument().selection;
            wanted = null;
            place = kept;
          },
        })]
      : [],
  ];

  onScript();

  if (selects) {
    onSelection();
  }

  return {
    goTo(id: string): void {
      if (isSelecting()) {
        isOwn = true;
        pickTextDraw(id, { range: false, toggle: false });
        isOwn = false;
      }
      else {
        pointed = id;
        view.dispatch({ effects: mark() });
      }

      show(id);
    },

    dispose(): void {
      unsubscribes.forEach(unsubscribe => unsubscribe());

      if (revealing !== null) {
        cancelAnimationFrame(revealing);
      }

      if (light !== null) {
        clearTimeout(light);
      }

      if (refusal !== null) {
        clearTimeout(refusal);
      }

      view.destroy();
    },
  };
}
