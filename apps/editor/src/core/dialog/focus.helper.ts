import type { TNullable } from "@eoussama/core";

import type { TPopupFocus, TPopupWay } from "../types/focus.type.ts";



/**
 * @description
 * What opens over the editor and is given the focus as it does: a dialog, what opens beside a field, and the picker beside the toolbox
 */
export const POPUP = ":is([data-slot=dialog-content], [data-slot=popover-content], [data-slot=tool-picker])";

/**
 * @description
 * Leave the focus where it is as something beside a dialog is pressed, with any button. A dialog that stays would have it on nothing otherwise,
 * and the next key would be a shortcut of the editor behind.
 *
 * @param event - The button of the mouse going down
 */
export function stayInside(event: Pick<Event, "preventDefault">): void {
  event.preventDefault();
}

/**
 * @description
 * Find what a dialog, or what opens beside a field, gives the focus to as it opens: whatever in it is marked with `data-first-focus`.
 * A button or a field with `autoFocus` takes the focus before the dialog has noted where it was, and the focus would be lost as the dialog closes.
 *
 * @returns What is marked, or true for the first thing in there that can have the focus, when nothing is marked or it is disabled
 */
export function findFirstFocus(): HTMLElement | true {
  // One dialog can take the place of another, which is still there for a moment as it fades. What opened last stands behind the others on the page:
  // what opens beside a field of a dialog is meant, and not the dialog.
  return Array.from(document.querySelectorAll(`${POPUP}[data-open]`)).at(-1)?.querySelector<HTMLElement>("[data-first-focus]:not(:disabled)") ?? true;
}

/**
 * @description
 * Tell what a dialog, or what opens beside a field, is asked to give the focus to now
 *
 * @param asked - What it is asked for, or undefined where nothing was said, which leaves it to find that by itself
 * @param way - What it was opened or closed with
 * @returns What is to have the focus, true for what it finds by itself, or false for nothing
 */
export function findAskedFocus(asked: TPopupFocus | undefined, way: TPopupWay): HTMLElement | boolean {
  if (typeof asked === "function") {
    const told = asked(way);

    return told === undefined ? false : told ?? true;
  }

  return typeof asked === "object" ? asked.current ?? true : asked ?? true;
}

/**
 * @description
 * Check if nothing but what closes has the focus: it is in there still, or nowhere
 *
 * @param popup - What closes, or null once it is gone
 * @returns True if it is free to be given on, false once something else took it
 */
export function isFocusFree(popup: TNullable<Element>): boolean {
  const focused = document.activeElement;

  return focused === null || focused === document.body || popup?.contains(focused) === true;
}

/**
 * @description
 * Have a menu that says itself what the focus goes back to say so only where nothing else has it by then. Base UI gives it there whatever has it,
 * and a dialog that an item opened takes it before the menu is gone. What is asked is asked in any case, since it can go by being asked.
 *
 * @param last - What the menu gives the focus to as it closes: something on the page, true for what had it before, or false for nothing
 * @returns The same, or nothing once something outside of the menus took the focus
 */
export function keepTaken(last: TPopupFocus | undefined): TPopupFocus | undefined {
  if (typeof last !== "function") {
    return last;
  }

  return (way) => {
    const told = last(way);
    const focused = document.activeElement;

    return focused === null || focused === document.body || focused.closest("[role=menu]") !== null ? told : false;
  };
}

/**
 * @description
 * Wait for a dialog, or for what opens beside a field, to be told to close, which it says of itself for as long as it fades.
 * It is heard of right after the page was changed for that, and before the browser tells of another key.
 *
 * @param popup - The dialog, which is open
 * @param onClose - Called once it closes
 */
export function watchClosing(popup: Element, onClose: () => void): void {
  const observer = new MutationObserver(() => {
    if (popup.hasAttribute("data-closed")) {
      observer.disconnect();
      onClose();
    }
  });

  observer.observe(popup, { attributeFilter: ["data-closed"] });
}
