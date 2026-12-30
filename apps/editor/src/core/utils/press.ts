import { EPlatform } from "@satd/keymap";
import { getPlatform } from "./platform.ts";



/**
 * @description
 * The mouse button a browser numbers 0: the main one, the left for most. A finger and the tip of a pen press with it as well.
 */
const MAIN_BUTTON = 0;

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
 * Check if the main button is still down, as a drag goes on: a page does not hear of a release while something of the system has the pointer
 *
 * @param event - What the pointer does
 * @returns True if it is, false when it was let go of by then
 */
export function isMainHeld(event: Pick<MouseEvent, "buttons">): boolean {
  return (event.buttons & MAIN_BUTTON_HELD) !== 0;
}
