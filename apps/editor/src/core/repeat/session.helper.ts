import type { TNullable } from "@eoussama/core";

import type { IGrid } from "../types/repeat.type.ts";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useRepeatStore } from "../../state/repeat.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { findPressed } from "../commands/shortcut.helper.ts";
import { REPEAT_TITLE } from "../consts/repeat.const.ts";
import { copyTraces } from "../document/trace.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { getKeymap } from "../shortcuts/keymap.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { isFieldEnter } from "../utils/keyboard.ts";
import { getPlatform } from "../utils/platform.ts";
import { isMainPress } from "../utils/press.ts";
import { countCells, describeKept, findExcess, holdGrid, readRepeated, repeatInGrid, toStartGrid } from "./grid.helper.ts";



/*
 * How the grid is made while its numbers are asked for. The copies are in the document all along, in a gesture that is open for as long as that takes:
 * what shows is what there will be, and giving it up takes them out again.
 *
 * A gesture that is open swallows the next one, which would go on from the document without the copies. So the grid is settled before anything else
 * hears of a press on the rest of the editor, and as anything else there takes the keys. What only moves the view leaves it open.
 */

/**
 * @description
 * What the numbers are asked for in
 */
const POPOVER = "[data-slot=repeat-popover]";

/**
 * @description
 * The button that opens the grid. It keeps the one that is open by itself, so a press on it is not one anywhere else, after which it would open the next.
 */
const BUTTON = `button[data-command="${ECommand.REPEAT_IN_GRID}"]`;

/**
 * @description
 * What the Tab key goes to before and after what is in a popover, for that to know. It goes away with it.
 */
const POPOVER_ENDS = "[data-base-ui-focus-guard]";

/**
 * @description
 * What the commands that leave a grid open are for: they change how the canvas is looked at, or what the pointer does next, and nothing of the document
 */
const BESIDE_GROUPS: ReadonlyArray<string> = [ECommandGroup.VIEW, ECommandGroup.TOOL];

/**
 * @description
 * Stops the listening of the grid that is open, or null while none is
 */
let stop: TNullable<() => void> = null;

/**
 * @description
 * Check if something is in the popover of the grid
 *
 * @param target - What a press or a key is on
 * @returns True if it is, false otherwise
 */
function isInPopover(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(POPOVER) !== null;
}

/**
 * @description
 * Check if something is the button that opens the grid, or is in it
 *
 * @param target - What a press or a key is on
 * @returns True if it is, false otherwise
 */
function isInButton(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(BUTTON) !== null;
}

/**
 * @description
 * Check if something is the canvas, or is in it
 *
 * @param target - What a press or a key is on
 * @returns True if it is, false otherwise
 */
function isInCanvas(target: TNullable<EventTarget>): boolean {
  return target instanceof Node && findCanvas()?.contains(target) === true;
}

/**
 * @description
 * Put the grid that is asked for in the document in place of the one it has, unless a server does not hold it: the canvas stays at the last one it does
 */
function show(): void {
  const { asked, repeated, shown, show: note } = useRepeatStore.getState();

  if (repeated === null || asked === shown || findExcess(asked, repeated) !== null) {
    return;
  }

  const { history, updateGesture } = useDocumentStore.getState();
  const origin = history.gesture?.origin.present.state ?? history.present.state;
  const { copies, document, groups, sources } = repeatInGrid(origin, asked, repeated);
  const made = new Set(copies);

  copyTraces(document.textdraws.filter(textdraw => made.has(textdraw.id)), sources);
  note();
  updateGesture(() => document, [...repeated.selection, ...copies], [...repeated.groups, ...groups]);
}

/**
 * @description
 * End what the grid listens for, and the popover with it. The canvas has the keys then, unless something else took them.
 *
 * @param isKept - Whether the grid was kept
 */
function end(isKept: boolean): void {
  const focused = document.activeElement;
  const isFree = focused === null || focused === document.body || isInPopover(focused) || focused.matches(POPOVER_ENDS);

  stop?.();
  stop = null;
  useRepeatStore.getState().end(isKept);

  if (isFree) {
    findCanvas()?.focus({ preventScroll: true });
  }
}

/**
 * @description
 * Keep the grid the canvas shows and end it, as one step of the history. What is still being typed counts, as it does wherever a field is left.
 * A grid of one is no step.
 */
export function settleGrid(): void {
  if (stop === null) {
    return;
  }

  if (document.activeElement instanceof HTMLElement && isInPopover(document.activeElement)) {
    document.activeElement.blur();
  }

  show();

  const { shown } = useRepeatStore.getState();
  const isMade = countCells(shown) > 1;

  if (isMade) {
    useAnnounceStore.getState().finish(describeKept(shown));
  }

  stop();
  useDocumentStore.getState().commitGesture();
  end(isMade);
}

/**
 * @description
 * Keep the grid that is asked for and end it, where there is more than one in it and a server holds it. It stays open otherwise.
 */
export function keepGrid(): void {
  const { asked, repeated } = useRepeatStore.getState();

  if (repeated !== null && countCells(asked) > 1 && findExcess(asked, repeated) === null) {
    settleGrid();
  }
}

/**
 * @description
 * Give the grid up: the document is as it was, with what was selected
 */
export function cancelGrid(): void {
  if (stop === null) {
    return;
  }

  // What was done from the command menu is to be told of once it is done.
  useAnnounceStore.getState().takeDone();
  stop();
  useDocumentStore.getState().cancelGesture();
  end(false);
}

/**
 * @description
 * Ask for other numbers. The document follows with the next picture, so that a key that is held gives one grid for each and no line of them to wait for.
 *
 * @param change - The numbers that are other than they were
 */
export function askGrid(change: Partial<IGrid>): void {
  const { ask, asked, repeated } = useRepeatStore.getState();

  if (repeated === null) {
    return;
  }

  ask(holdGrid({ ...asked, ...change }, repeated));
  requestAnimationFrame(show);
}

/**
 * @description
 * Begin to repeat what is selected in a grid, which the canvas shows from the start. Nothing begins while something else is being changed little by little,
 * and while a grid is open already.
 */
export function openGrid(): void {
  const repeated = readRepeated();
  const { beginGesture, history } = useDocumentStore.getState();

  if (stop !== null || repeated === null || history.gesture !== null) {
    return;
  }

  beginGesture(REPEAT_TITLE);

  const { gesture } = useDocumentStore.getState().history;

  /**
   * @description
   * Settle the grid on a press of the main button anywhere else, unless it only moves the view
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent): void => {
    const isOfView = isInCanvas(event.target) && (useViewStore.getState().hand || useToolStore.getState().tool === EStageTool.ZOOM);

    if (isMainPress(event) && !isInPopover(event.target) && !isInButton(event.target) && !isOfView) {
      settleGrid();
    }
  };

  /**
   * @description
   * Settle the grid as something other than the canvas takes the keys, such as a dialog or the command menu.
   * What stands at the ends of the popover for the Tab key hands the focus on by itself, and back into the popover where that is gone already: it hears of it no more.
   *
   * @param event - The focus going there
   */
  const onFocusIn = (event: FocusEvent): void => {
    if (!isInPopover(event.target) && !isInButton(event.target) && !isInCanvas(event.target)) {
      if (event.target instanceof Element && event.target.matches(POPOVER_ENDS)) {
        event.stopImmediatePropagation();
      }

      settleGrid();
    }
  };

  /**
   * @description
   * Have Enter keep the grid and Escape give it up from the canvas too, which has the keys after the view was moved with the pointer.
   * The grid is settled before a shortcut does anything with the document, as a press elsewhere does it: what is saved, copied or tried out is what is kept.
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    const isOnCanvas = isInCanvas(event.target);

    if (isOnCanvas && !event.isComposing && (event.key === "Escape" || isFieldEnter(event))) {
      event.preventDefault();
      event.stopPropagation();
      (event.key === "Escape" ? cancelGrid : keepGrid)();

      return;
    }

    const command = findPressed(event, getKeymap(useSettingsStore.getState().settings.shortcuts), getPlatform());

    if (command !== null && (isOnCanvas || command.whileTyping) && (command.id === ECommand.PREVIEW || !BESIDE_GROUPS.includes(command.group))) {
      settleGrid();
    }
  };

  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("focusin", onFocusIn, true);
  window.addEventListener("keydown", onKeyDown, true);

  // Anything else that changes the document ends the gesture by itself, as undo does, which takes the grid with it. Redo brings that back, so its numbers count as used.
  const unsubscribe = useDocumentStore.subscribe(({ history: { gesture: now } }) => now !== gesture && end(countCells(useRepeatStore.getState().shown) > 1));

  stop = () => {
    unsubscribe();
    window.removeEventListener("pointerdown", onPointerDown, true);
    window.removeEventListener("focusin", onFocusIn, true);
    window.removeEventListener("keydown", onKeyDown, true);
  };

  useRepeatStore.getState().start(repeated, toStartGrid(repeated, useRepeatStore.getState().used));
  show();
}
