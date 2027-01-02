import type { TNullable } from "@eoussama/core";

import { LINK_MARK } from "@satd/link";



/**
 * @description
 * How long after a link was taken out of the address of the page the browser may still tell of it in another way, in milliseconds
 */
const ECHO_TIME = 10_000;

/**
 * @description
 * The link that was last taken out of the address of the page, and when, or null before the first
 */
let taken: TNullable<{ readonly address: string; readonly at: number }> = null;

/**
 * @description
 * Check if an address is one of a screen that was shared by link. What is in it is not looked at.
 *
 * @param address - The address, that of the page unless given
 * @returns True if it is, false otherwise
 */
export function isLinked(address: string = window.location.href): boolean {
  return address.includes(LINK_MARK);
}

/**
 * @description
 * Take the screen of a link out of the address of the page, so that a reload does not open it again
 *
 * @returns The address as it was
 */
export function takeAddress(): string {
  const { href, pathname, search } = window.location;

  window.history.replaceState(window.history.state, "", `${pathname}${search}`);
  taken = { address: href, at: performance.now() };

  return href;
}

/**
 * @description
 * Put a link back into the address of the page whose screen only shows once the page is loaded anew, for that to open it
 *
 * @param address - The link
 */
export function giveAddress(address: string): void {
  window.history.replaceState(window.history.state, "", address.slice(address.indexOf("#")));
}

/**
 * @description
 * Check if a link the browser tells of is the one that was taken out of the address of the page a moment ago, which it tells the installed editor of twice.
 * It is asked once for each that it tells of: one that comes again after that was clicked again.
 *
 * @param address - The link
 * @returns True if it is, false otherwise
 */
export function wasJustTaken(address: string): boolean {
  const isEcho = taken !== null && taken.address === address && performance.now() - taken.at < ECHO_TIME;

  if (isEcho) {
    taken = null;
  }

  return isEcho;
}
