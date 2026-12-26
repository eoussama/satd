import type { IPoint } from "@satd/viewport";



/**
 * @description
 * The button of the mouse that asks for a menu, as the browser numbers them
 */
const RIGHT_BUTTON = 2;

/**
 * @description
 * Check if a menu was asked for with a press on a place: with the right button, a click with Control held on Apple's systems,
 * or a finger or a pen held down. A keyboard has a key that asks for one too, for which browsers tell of a pointer
 * that pressed no button in the middle of what has the focus.
 *
 * @param event - What asked for the menu
 * @returns True if a pointer pressed the place, false when it was asked for from the keyboard
 */
export function isFromPointer(event: MouseEvent): boolean {
  return event.button === RIGHT_BUTTON || event.ctrlKey || (event instanceof PointerEvent && (event.pointerType === "touch" || event.pointerType === "pen"));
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
