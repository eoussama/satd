import type { TNullable } from "@eoussama/core";

import { isKeyboardWorked } from "./keyboard.ts";



/**
 * @description
 * Scroll the list an element is in just far enough for the element to show, and not at all when it shows already.
 * It is made to be the ref of an element, which it then brings into view as the element appears.
 *
 * @param element - The element, or null as it goes away
 */
export function reveal(element: TNullable<Element>): void {
  element?.scrollIntoView({ block: "nearest" });
}

/**
 * @description
 * Scroll what has just taken the focus into view whole, both ways. A browser leaves what shows in part where it is,
 * which in a bar that scrolls sideways can be the first letter of a button.
 *
 * @param event - The focus something took
 * @param event.target - What took it
 */
export function revealFocused(event: { readonly target: Element }): void {
  event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
}

/**
 * @description
 * Scroll a field the keyboard goes to into view whole, with room for its frame, wherever it is. Safari scrolls just far enough
 * for what the field holds to show, which can leave the lower edge of it out of view. What is clicked stays where it is under the pointer.
 *
 * @returns Stops it
 */
export function revealFields(): () => void {
  /**
   * @description
   * Bring a field into view that has just taken the focus
   *
   * @param event - The focus being taken
   */
  const onFocus = (event: FocusEvent): void => {
    if (isKeyboardWorked() && (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
      reveal(event.target);
    }
  };

  window.addEventListener("focusin", onFocus);

  return () => window.removeEventListener("focusin", onFocus);
}
