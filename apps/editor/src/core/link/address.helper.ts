import type { TNullable } from "@eoussama/core";

import { LINK_MARK } from "@satd/link";
import { LINK_STORAGE_KEY } from "../consts/storage.const.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { hashText } from "../project/content.helper.ts";
import { readStorage, writeStorage } from "../storage/storage.helper.ts";



/**
 * @description
 * How long after a link was opened, or the page was loaded, the browser may still tell of it in another way, in milliseconds
 */
const ECHO_TIME = 10_000;

/**
 * @description
 * The link this page opened last, and when, or null before the first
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
  noteTaken(href);

  return href;
}

/**
 * @description
 * Take note that the screen of a link is opened, for the browser may tell of that link again: the installed editor is told of the one in its address as a launch as well,
 * and of its last launch once more as its window is reloaded, by when the screen can have been changed.
 *
 * @param address - The link
 */
export function noteTaken(address: string): void {
  taken = { address, at: performance.now() };
  writeStorage(LINK_STORAGE_KEY, hashText(address), EStorageArea.WINDOW);
}

/**
 * @description
 * Check if a link the browser tells of is one that was opened already, and not somebody opening it again: it was taken a moment ago, or by this window before it was reloaded just now
 *
 * @param address - The link
 * @returns True if it is, false otherwise
 */
export function wasJustTaken(address: string): boolean {
  const now = performance.now();

  if (taken !== null) {
    return taken.address === address && now - taken.at < ECHO_TIME;
  }

  const isReloaded = performance.getEntriesByType("navigation").some(entry => (entry as PerformanceNavigationTiming).type === "reload");

  return isReloaded && now < ECHO_TIME && readStorage(LINK_STORAGE_KEY, value => value === hashText(address), EStorageArea.WINDOW);
}
