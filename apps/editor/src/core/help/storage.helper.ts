import type { IHelpRecord } from "../types/help.type.ts";

import { isObject } from "@eoussama/core";
import { HELP_ENTRIES } from "../consts/help-entry.const.ts";
import { HELP_STORAGE_KEY } from "../consts/storage.const.ts";
import { readStorage, writeStorage } from "../storage/storage.helper.ts";



/**
 * @description
 * What is known of the help before anybody opened it
 */
const NEW_RECORD: IHelpRecord = { isOpen: false, entry: null, steps: {}, done: [] };

/**
 * @description
 * Check if something is the id of what the help has to read
 *
 * @param id - Whatever was found
 * @returns True if it is, false otherwise
 */
function isEntry(id: unknown): id is string {
  return HELP_ENTRIES.some(entry => entry.id === id);
}

/**
 * @description
 * Read what is known of the help from what the browser kept, which is not trusted: what is wrong in it is left out.
 *
 * @param value - What the browser kept
 * @returns What is known
 */
export function parseHelp(value: unknown): IHelpRecord {
  if (!isObject(value)) {
    return NEW_RECORD;
  }

  const { done, entry, isOpen, steps } = value;
  const begun = isObject(steps) ? Object.entries(steps).filter((pair): pair is [string, number] => isEntry(pair[0]) && Number.isSafeInteger(pair[1]) && Number(pair[1]) >= 0) : [];

  return { isOpen: isOpen === true, entry: isEntry(entry) ? entry : null, steps: Object.fromEntries(begun), done: Array.isArray(done) ? done.filter(isEntry) : [] };
}

/**
 * @description
 * Read what the browser keeps of the help
 *
 * @returns What is known
 */
export function readHelp(): IHelpRecord {
  return readStorage(HELP_STORAGE_KEY, parseHelp);
}

/**
 * @description
 * Keep what is known of the help
 *
 * @param record - What is known
 */
export function writeHelp(record: IHelpRecord): void {
  const { done, entry, isOpen, steps } = record;

  writeStorage(HELP_STORAGE_KEY, { done, entry, isOpen, steps });
}
