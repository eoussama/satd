import { EPlatform } from "@satd/keymap";
import { getPlatform } from "./platform.ts";



/**
 * @description
 * The mouse button a browser numbers 0: the main one, the left for most. A finger and the tip of a pen press with it as well.
 */
const MAIN_BUTTON = 0;

/**
 * @description
 * The mouse button a browser numbers 2, which asks for a menu: the right one for most
 */
const MENU_BUTTON = 2;

/**
 * @description
 * The bit that says the main button is down among the buttons a browser says are held
 */
const MAIN_BUTTON_HELD = 1;

/**
 * @description
 * Check if a press is one of the main button. On Apple's systems one with Control held is a right click, which opens a menu.
 *
 * @param event - The pointer going down
 * @returns True if it is, false otherwise
 */
export function isMainPress(event: Pick<MouseEvent, "button" | "ctrlKey">): boolean {
  return event.button === MAIN_BUTTON && !(event.ctrlKey && getPlatform() === EPlatform.APPLE);
}

/**
 * @description
 * Check if a press asks for a menu: one of the right button, and on Apple's systems one with Control held as well
 *
 * @param event - The pointer going down
 * @returns True if it does, false otherwise
 */
export function isMenuPress(event: Pick<MouseEvent, "button" | "ctrlKey">): boolean {
  return event.button === MENU_BUTTON || (event.button === MAIN_BUTTON && !isMainPress(event));
}

/**
 * @description
 * Take a press for a drag of what it is on: that has the focus, for the Escape key to end the drag, and nothing else comes of the press.
 * Safari goes on to select text with one that is dragged, whatever has the pointer, and gives the focus to a field that comes under it.
 *
 * @param event - The button of the mouse going down
 */
export function holdPress(event: Pick<MouseEvent, "button" | "ctrlKey" | "preventDefault"> & { readonly currentTarget: HTMLElement }): void {
  if (isMainPress(event)) {
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
  }
}

/**
 * @description
 * Check if the main button is still down, as a drag goes on: a page does not hear of a release while something of the system has the pointer
 *
 * @param event - What the pointer does
 * @returns True if it is, false when it was let go of by then
 */
export function isMainHeld(event: Pick<MouseEvent, "buttons">): boolean {
  return (event.buttons & MAIN_BUTTON_HELD) !== 0;
}
