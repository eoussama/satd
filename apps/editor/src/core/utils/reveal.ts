import type { TNullable } from "@eoussama/core";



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
