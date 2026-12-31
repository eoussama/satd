import type { TStorageArea } from "../enums/storage-area.enum.ts";

import { tryCatchSync } from "@eoussama/core";
import { EStorageArea } from "../enums/storage-area.enum.ts";



/**
 * @description
 * Get what holds the values that reach as far as asked. A browser whose storage is turned off throws as it is only named.
 *
 * @param area - How far they reach
 * @returns What holds them
 */
function getArea(area: TStorageArea): Storage {
  return area === EStorageArea.WINDOW ? sessionStorage : localStorage;
}

/**
 * @description
 * Read what the browser keeps under a key, through a function that makes sense of it.
 * What is kept is not trusted: it may be from an older build, cut short, or not the editor's at all.
 * So the function is handed whatever JSON was found, and is the one to tell what of it can be used.
 * It is handed null when there is nothing to hand it: nothing kept, a text that is not JSON,
 * or a browser that keeps nothing, which storage turned off is. Nothing here throws.
 *
 * @param key - The key the value is kept under
 * @param read - Makes the value out of whatever was found, or out of null
 * @param area - How far the value reaches, which is every window unless given
 * @returns What the function made of it
 */
export function readStorage<T>(key: string, read: (value: unknown) => T, area: TStorageArea = EStorageArea.BROWSER): T {
  const [, text] = tryCatchSync<Error, string | null>(() => getArea(area).getItem(key));
  const [, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text ?? "null"));

  return read(value);
}

/**
 * @description
 * Keep a value in the browser under a key, as JSON, in place of what was there.
 * Nothing here throws: a browser that keeps nothing, or has no room left, only keeps the value it had.
 *
 * @param key - The key to keep the value under
 * @param value - The value to keep, which has to be one JSON can write
 * @param area - How far the value reaches, which is every window unless given
 * @returns True if the value was kept, false otherwise
 */
export function writeStorage(key: string, value: unknown, area: TStorageArea = EStorageArea.BROWSER): boolean {
  const [error] = tryCatchSync<Error, void>(() => getArea(area).setItem(key, JSON.stringify(value)));

  return error === null;
}

/**
 * @description
 * Take out of the browser what it keeps under a key. Nothing here throws, and taking out what is not there is no failure.
 *
 * @param key - The key the value is kept under
 * @param area - How far the value reaches, which is every window unless given
 */
export function removeStorage(key: string, area: TStorageArea = EStorageArea.BROWSER): void {
  tryCatchSync<Error, void>(() => getArea(area).removeItem(key));
}

/**
 * @description
 * List the keys the browser keeps something under for every window. Nothing here throws, and a browser that keeps nothing has none.
 *
 * @param prefix - What the keys start with
 * @returns The keys
 */
export function listStorage(prefix: string): Array<string> {
  const [, keys] = tryCatchSync<Error, Array<string>>(() => Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? ""));

  return (keys ?? []).filter(key => key.startsWith(prefix));
}
