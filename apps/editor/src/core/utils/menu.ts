import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import { EPlatform } from "@satd/keymap";
import { getPlatform } from "./platform.ts";



/**
 * @description
 * The button of the mouse that asks for a menu, as the browser numbers them
 */
const RIGHT_BUTTON = 2;

/**
 * @description
 * How far from where a button went down or up a menu is asked for at the most, in CSS pixels
 */
const PRESS_SLOP = 2;

/**
 * @description
 * Where a button of the mouse went down or up last, null before the first, and undefined while nothing watches for it
 */
let pressed: TNullable<IPoint> | undefined;

/**
 * @description
 * What asked for a menu again, at the place it is to open at
 */
const placed = new WeakSet<Event>();

/**
 * @description
 * Check if a press of the main button is a right click: on Apple's systems one with Control held is. It opens a menu, which takes the pointer,
 * and the browser never tells of the button being let go of, so nothing is to be begun with it.
 *
 * @param event - The button going down
 * @param event.ctrlKey - Whether Control is held
 * @returns True if it asks for a menu, false otherwise
 */
export function asksForMenu(event: { readonly ctrlKey: boolean }): boolean {
  return event.ctrlKey && getPlatform() === EPlatform.APPLE;
}

/**
 * @description
 * Check if a menu was asked for with a press on a place: with the right button, a click with Control held on Apple's systems,
 * or a finger or a pen held down. A keyboard has keys that ask for one too, for which browsers tell of a pointer in the middle of what
 * has the focus that pressed no button, or, in Safari, of one that pressed the right button at its lower corner, where no button was pressed.
 *
 * @param event - What asked for the menu
 * @returns True if a pointer pressed the place, false when it was asked for from the keyboard
 */
export function isFromPointer(event: MouseEvent): boolean {
  if (event instanceof PointerEvent && (event.pointerType === "touch" || event.pointerType === "pen")) {
    return true;
  }

  const isThere = pressed === undefined || (pressed !== null && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) <= PRESS_SLOP);

  return (event.button === RIGHT_BUTTON || event.ctrlKey) && isThere;
}

/**
 * @description
 * Make what asks for a menu again
 *
 * @param place - Where it is asked for, in CSS pixels from the window's top left corner
 * @returns What asks for it
 */
function askAgain(place: IPoint): MouseEvent {
  return new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: place.x, clientY: place.y });
}

/**
 * @description
 * Have a menu that was asked for from the keyboard open beside what it is about. A browser puts it in the middle of what has the focus,
 * which for a list or for the canvas is nowhere near what is selected. The asking is taken back, and is made again at the place.
 * One that was made with a pointer, or that was made again already, is left as it is.
 *
 * @param event - What asked for the menu, before the menu hears of it
 * @param place - Where it is to open, in CSS pixels from the window's top left corner
 * @returns True if the menu was asked for again and nothing is left to do with the event, false when it is to be gone on with
 */
export function placeMenu(event: MouseEvent, place: IPoint): boolean {
  if (placed.has(event) || isFromPointer(event)) {
    return false;
  }

  const again = askAgain(place);

  placed.add(again);
  event.preventDefault();
  event.stopPropagation();
  event.target?.dispatchEvent(again);

  return true;
}

/**
 * @description
 * Tell the menus that are asked for from the keyboard from the others, for as long as the editor shows: by where the buttons of the mouse go down and up.
 * Safari asks for one at the lower corner of what has the focus, of whatever lies there, which can be the edge of the panel beside it.
 * It is asked for again of what has the focus then. Another browser tells of no button, and always of what the menu is asked for:
 * in Chrome that need not be what has the focus, when a screen reader asks.
 *
 * @returns Stops it
 */
export function watchMenus(): () => void {
  /**
   * @description
   * Take note of the place
   *
   * @param event - The button going down or up
   */
  const onPress = (event: PointerEvent): void => {
    pressed = { x: event.clientX, y: event.clientY };
  };

  /**
   * @description
   * Hand on what the keyboard asked for beside what has the focus
   *
   * @param event - What asks for a menu, before anything else hears of it
   */
  const onMenu = (event: MouseEvent): void => {
    const focused = document.activeElement;

    if (!event.isTrusted || event.button !== RIGHT_BUTTON || isFromPointer(event) || focused === null || focused === document.body || focused.contains(event.target as Node)) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    focused.dispatchEvent(askAgain({ x: event.clientX, y: event.clientY }));
  };

  pressed = null;
  window.addEventListener("pointerdown", onPress, true);
  window.addEventListener("pointerup", onPress, true);
  window.addEventListener("contextmenu", onMenu, true);

  return () => {
    pressed = undefined;
    window.removeEventListener("pointerdown", onPress, true);
    window.removeEventListener("pointerup", onPress, true);
    window.removeEventListener("contextmenu", onMenu, true);
  };
}
