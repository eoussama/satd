import type { TNullable } from "@eoussama/core";

import type { ITipRecord } from "../types/support.type.ts";

import { isObject } from "@eoussama/core";
import { TIP_STORAGE_KEY, TIP_VERSION } from "../consts/storage.const.ts";
import { NEW_TIP_RECORD } from "../consts/support.const.ts";
import { readStorage, writeStorage } from "../storage/storage.helper.ts";



/**
 * @description
 * Check if something is a whole number that counts something or tells a time
 *
 * @param value - Whatever was found
 * @returns True if it is, false otherwise
 */
function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

/**
 * @description
 * Read what is known from what the browser kept, which is not trusted: where a part of it is wrong none of it counts, so that nobody is reminded too early.
 * That somebody said not to be reminded is believed whatever else is there.
 *
 * @param value - What the browser kept
 * @returns What is known, or null where a newer version of the editor keeps it, which this one leaves alone
 */
export function parseTip(value: unknown): TNullable<ITipRecord> {
  if (!isObject(value)) {
    return NEW_TIP_RECORD;
  }

  const { day, days, isOff, shownAt, tippedAt, uses, version } = value;

  if (typeof version === "number" && version > TIP_VERSION) {
    return null;
  }

  const isTime = (time: unknown): time is TNullable<number> => time === null || isCount(time);

  return version === TIP_VERSION && isCount(days) && isCount(uses) && isTime(day) && isTime(shownAt) && isTime(tippedAt) && typeof isOff === "boolean"
    ? { day, days, isOff, shownAt, tippedAt, uses }
    : { ...NEW_TIP_RECORD, isOff: isOff === true };
}

/**
 * @description
 * Read what the browser keeps of it at this very moment, which another window can have changed
 *
 * @returns What is known, or null where a newer version of the editor keeps it
 */
export function readTip(): TNullable<ITipRecord> {
  return readStorage(TIP_STORAGE_KEY, parseTip);
}

/**
 * @description
 * Change what the browser keeps of it, out of what it has at this very moment
 *
 * @param change - Makes what is known after the change of what is known before it
 * @returns What the browser keeps now, or null where it does not keep it, or leaves it to a newer version of the editor
 */
export function changeTip(change: (record: ITipRecord) => ITipRecord): TNullable<ITipRecord> {
  const before = readTip();

  if (before === null) {
    return null;
  }

  const after = change(before);

  return after === before || writeStorage(TIP_STORAGE_KEY, { version: TIP_VERSION, ...after }) ? after : null;
}
