import type { TNullable } from "@eoussama/core";



/**
 * @description
 * How far the frame of what has the focus reaches around it at the most, in CSS pixels
 */
const FRAME = 4;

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
 * Scroll what the keys have just gone to, with the frame around it, into view in the list or the panel it scrolls with, and no further than that takes.
 * Chrome does so by itself. Firefox leaves what shows in part where it is, so that the last button at the edge of a list had half a frame.
 * What is taller than what it scrolls in, as a field of code can be, is left where it is.
 *
 * @param target - What took the focus
 */
export function revealStop(target: TNullable<EventTarget>): void {
  let scroller = target instanceof Element ? target.parentElement : null;

  while (scroller !== null && (scroller.scrollHeight <= scroller.clientHeight || !/auto|scroll/.test(getComputedStyle(scroller).overflowY))) {
    scroller = scroller.parentElement;
  }

  if (scroller === null || !(target instanceof Element)) {
    return;
  }

  const [stop, view] = [target.getBoundingClientRect(), scroller.getBoundingClientRect()];
  const above = stop.top - FRAME - view.top;
  const below = stop.bottom + FRAME - view.bottom;

  if (stop.height + 2 * FRAME <= view.height && (above < 0 || below > 0)) {
    scroller.scrollTop += above < 0 ? above : below;
  }
}
