import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";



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
 * Take note of where the buttons of the mouse go down and up, for a menu that is asked for from the keyboard to be told from one that is not
 *
 * @returns Stops the watching
 */
export function watchPresses(): () => void {
  /**
   * @description
   * Take note of the place
   *
   * @param event - The button going down or up
   */
  const onPress = (event: PointerEvent): void => {
    pressed = { x: event.clientX, y: event.clientY };
  };

  pressed = null;
  window.addEventListener("pointerdown", onPress, true);
  window.addEventListener("pointerup", onPress, true);

  return () => {
    pressed = undefined;
    window.removeEventListener("pointerdown", onPress, true);
    window.removeEventListener("pointerup", onPress, true);
  };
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
 * Have a menu that was asked for from the keyboard open beside what it is about. A browser puts it in the middle of what has the focus,
 * which for a list or for the canvas is nowhere near what is selected. The asking is taken back, and is made again at the place.
 * One that was made with a pointer, or that was made again already, is left as it is.
 *
 * @param event - What asked for the menu, before the menu hears of it
 * @param place - Where it is to open, in CSS pixels from the window's top left corner
 * @returns True if the menu was asked for again and nothing is left to do with the event, false when it is to be gone on with
 */
export function placeMenu(event: MouseEvent, place: IPoint): boolean {
  if (!event.isTrusted || isFromPointer(event)) {
    return false;
  }

  event.preventDefault();
  event.stopPropagation();
  event.target?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: place.x, clientY: place.y }));

  return true;
}
