import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What the Tab key can stop at, before it is known whether it does
 */
const STOPS = "a[href], button, input, select, textarea, [tabindex], [contenteditable='true']";

/**
 * @description
 * List what the Tab key stops at in a part of the page, in its order, whether each can be gone to now or not.
 * What lies beside the editor, as a card of the tour does, has its stops out of that order while the focus is elsewhere, and notes on each what it is
 * once the focus comes: those are stops as well.
 *
 * @param root - The part of the page
 * @returns The elements
 */
export function listStops(root: Element): Array<HTMLElement> {
  return [...root.querySelectorAll<HTMLElement>(STOPS)].filter(element => element.tabIndex >= 0 || element.dataset.tabindex !== undefined);
}

/**
 * @description
 * Check if something on the page shows, by its style and that of everything it is in. A browser can be asked for that, but Safari only since version 17.4.
 *
 * @param element - The element
 * @returns True if it does, false otherwise
 */
function isShown(element: Element): boolean {
  let outer: TNullable<Element> = element;

  while (outer !== null && getComputedStyle(outer).display !== "none") {
    outer = outer.parentElement;
  }

  return outer === null && getComputedStyle(element).visibility !== "hidden";
}

/**
 * @description
 * Check if something can have the focus now: it is on the page, it shows, and it is not disabled
 *
 * @param element - The element
 * @returns True if it can, false otherwise
 */
export function isReachable(element: Element): boolean {
  return element.isConnected && !element.matches(":disabled") && element.closest("[inert], [hidden]") === null && isShown(element);
}
