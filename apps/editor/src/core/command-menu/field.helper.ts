import type { TNullable } from "@eoussama/core";

import type { IPlace } from "../focus/keep.helper.ts";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useRepeatStore } from "../../state/repeat.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { isCovered } from "../dialog/dialog.helper.ts";
import { fillPlace, toPlace } from "../focus/keep.helper.ts";
import { isReachable } from "../focus/stops.helper.ts";
import { settleTyping } from "../sheet/engine.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { isKeyboardWorked, workKeyboard } from "../utils/keyboard.ts";



/*
 * What becomes of the focus while the command menu is open, and of the field that is typed in.
 * What had the focus as the menu opened has it again as the menu closes, unless what was done from it has the focus then.
 * Where it is gone by then, as a layer that was deleted from the menu, what is in its place has it, for whoever works from the keyboard.
 * How the focus got where it is stays what it was as well: the keys that go through the menu move no focus in the editor.
 * A field takes what is typed in it, or gives it up, as it is left. The menu has the focus for a moment and gives it back,
 * and leaving a field for it is not leaving the field: it is not told, so that what was typed there is as it was.
 * It is told after all when the focus does not come back to it, because what was done from the menu has it somewhere else.
 */

/**
 * @description
 * What the command menu is in
 */
const MENU = "[data-command-menu]";

/**
 * @description
 * What a dialog is in that is told to close, and still there for a moment as it fades
 */
const CLOSING = ":is([role=dialog], [role=alertdialog]):not([data-open])";

/**
 * @description
 * What had the focus as the menu opened, or null when nothing had it
 */
let origin: TNullable<HTMLElement> = null;

/**
 * @description
 * Where that was, or null when nothing had the focus
 */
let place: TNullable<IPlace> = null;

/**
 * @description
 * Whether the editor was worked from the keyboard as the menu opened
 */
let wasWorked = false;

/**
 * @description
 * The field that is held, or null while none is
 */
let held: TNullable<HTMLElement> = null;

/**
 * @description
 * What had the focus before the menu that a dialog, the preview or a question was opened from, or null when none was opened from there
 */
let awaited: TNullable<HTMLElement> = null;

/**
 * @description
 * Keep the field from hearing that the focus left it
 *
 * @param event - The focus leaving something
 */
function onFocusOut(event: FocusEvent): void {
  if (event.target === held) {
    event.stopImmediatePropagation();
  }
}

/**
 * @description
 * Keep the field from hearing that the focus is back, which would select all of what is in it, and hold it no longer
 *
 * @param event - The focus coming to something
 */
function onFocusIn(event: FocusEvent): void {
  if (event.target === held) {
    event.stopImmediatePropagation();
    letGo();
  }
}

/**
 * @description
 * Hold no field anymore
 */
function letGo(): void {
  held = null;
  window.removeEventListener("focusout", onFocusOut, true);
  window.removeEventListener("focusin", onFocusIn, true);
}

/**
 * @description
 * Remember what has the focus, and hold it if it is a field, from before the menu takes the focus.
 * The window hears of the focus before anything in it does, which is where the field is kept from hearing.
 * The field of a text that is typed right on the canvas goes away with the focus: the canvas has it again in its place.
 */
export function holdFocus(): void {
  const active = document.activeElement;
  const canvas = findCanvas();
  const field = canvas?.contains(active) === true ? canvas : active;

  letGo();
  origin = field instanceof HTMLElement && field !== document.body ? field : null;
  place = origin === null ? null : toPlace(origin);
  wasWorked = isKeyboardWorked();

  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    held = field;
    window.addEventListener("focusout", onFocusOut, true);
    window.addEventListener("focusin", onFocusIn, true);
  }
}

/**
 * @description
 * Have a dialog give the focus to something else than what had it as the dialog opened, where that is gone by the time it closes
 *
 * @param element - What is to have it
 */
export function awaitFocus(element: HTMLElement): void {
  awaited = element;
}

/**
 * @description
 * Tell the field that is held that it was left, when the focus is not back in it by now: it takes what was typed in it, or gives it up,
 * as it does whenever it is left. Without a field that is held nothing happens.
 */
export function releaseField(): void {
  const field = held;

  letGo();

  if (field !== null && field.isConnected && document.activeElement !== field) {
    field.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: document.activeElement }));
  }
}

/**
 * @description
 * Check if a field that is told it was left was left for something else, and not only asked to take what was typed in it.
 * One that goes away for that has the focus go where it does with Enter.
 *
 * @param event - The event the field is told by
 * @param event.currentTarget - The field
 * @returns True if something else has the focus or is about to, false while the field still has it
 */
export function isFieldLeft(event: { readonly currentTarget: Element }): boolean {
  return document.activeElement !== event.currentTarget;
}

/**
 * @description
 * Take what is being typed as typed, before what is done now goes by the document, as saving it does. The field that is typed in is told that it was left
 * and keeps the focus, with the caret where it is, and so is one that waits under the menu. The text of the document has what was typed in it as well.
 */
export function takeTyped(): void {
  const field = held ?? document.activeElement;

  if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && field.closest(MENU) === null) {
    const waiting = held;

    // The one that is held is kept from hearing that it was left.
    held = null;
    field.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    held = waiting;
  }

  settleTyping();
}

/**
 * @description
 * Give the focus back to what had it before the menu, at once as the menu closes, so that the next key is for it already.
 * It stays where it is when what was done from the menu has it by then, as a field that opened, or is about to, as a dialog.
 * When nothing had it before the menu nothing has it, and the keys are the canvas's.
 * What went away meanwhile gives it to what is in its place, as it does wherever a key makes it go.
 */
export function returnFocus(): void {
  const state = useDialogStore.getState();
  const { customs, dialog, question, settings } = state;
  const active = document.activeElement;
  // The menu may be gone from the page by now, and the focus with it.
  const isFree = active === null || active === document.body || active.closest(MENU) !== null;
  // The dialog the menu was opened over goes on, unless it closed with the menu.
  const over = origin?.closest("[role='dialog']") ?? null;
  const isInDialog = over?.hasAttribute("data-open") === true;
  const isAwaited = (!isInDialog && (settings || customs || dialog !== null)) || question !== null || usePropertiesStore.getState().asked !== null || useSheetStore.getState().asked !== null || useLayersStore.getState().sought || useRepeatStore.getState().repeated !== null;

  // What had the focus in a dialog that made room for the next goes with it, and what waits for that one goes on waiting.
  if (isCovered(state) && over === null) {
    awaited = origin;
  }

  if (isFree && !isAwaited) {
    if (origin !== null && isReachable(origin)) {
      origin.focus({ preventScroll: true });
    }
    else if (place !== null && wasWorked) {
      fillPlace(place);
    }

    workKeyboard(wasWorked);
  }

  if (isFree && active instanceof HTMLElement && document.activeElement === active) {
    active.blur();
  }

  origin = null;
  place = null;
  releaseField();
}

/**
 * @description
 * Find what a dialog, the preview or a question gives the focus to as it goes. Opened from the menu it only knows of the menu, which is gone by then:
 * what had the focus before the menu has it again. What was opened or gone to in the moment it takes to go has the focus by then, and keeps it.
 *
 * @returns What had the focus, true for what the dialog noted itself, or false to leave the focus where it is
 */
export function findLastFocus(): HTMLElement | boolean {
  const active = document.activeElement;

  if (active !== null && active !== document.body && active.closest(CLOSING) === null) {
    return false;
  }

  // A question over a dialog goes back to what asked it there, and the dialog has yet to go.
  if (isCovered(useDialogStore.getState())) {
    return true;
  }

  const last = awaited;

  awaited = null;

  return last !== null && isReachable(last) ? last : true;
}
