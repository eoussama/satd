import type { TNullable } from "@eoussama/core";

import type { ITipRecord } from "../types/support.type.ts";

import { DAY, TIP_DAYS, TIP_MEMORY, TIP_PAUSE, TIP_THANKS, TIP_USES } from "../consts/support.const.ts";



/**
 * @description
 * Tell which day a time is on, where the user is
 *
 * @param time - The time, in milliseconds since the first of January 1970
 * @returns The number of the day, which goes up by one with each midnight there
 */
export function toDay(time: number): number {
  const date = new Date(time);

  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
}

/**
 * @description
 * Count the day the editor is used on. One that was counted already is not counted again, nor is the one before it, which somebody who travels can come back to.
 * Where the clock says another year than it did, the count begins anew.
 *
 * @param record - What is known
 * @param now - The time, in milliseconds since the first of January 1970
 * @returns What is known with that, the very same record where nothing is new
 */
export function countDay(record: ITipRecord, now: number): ITipRecord {
  const today = toDay(now);
  const { day, days } = record;

  if (day === null || today < day - 1 || today > day + TIP_MEMORY) {
    return { ...record, day: today, days: 1, uses: 0 };
  }

  return today > day ? { ...record, day: today, days: Math.min(days + 1, TIP_DAYS) } : record;
}

/**
 * @description
 * Count that something was taken out of the editor, and the day it was done on
 *
 * @param record - What is known
 * @param now - The time, in milliseconds since the first of January 1970
 * @returns What is known with that, the very same record where nothing is new
 */
export function countUse(record: ITipRecord, now: number): ITipRecord {
  const counted = countDay(record, now);

  return counted.uses < TIP_USES ? { ...counted, uses: counted.uses + 1 } : counted;
}

/**
 * @description
 * Check if something was long enough ago. Something that is still to come is not: the clock was set back since.
 *
 * @param time - When it was, in milliseconds since the first of January 1970, or null if it never was
 * @param now - The time now
 * @param pause - How long ago it has to be, in milliseconds
 * @returns True if it was, or never was at all, false otherwise
 */
function isLongAgo(time: TNullable<number>, now: number, pause: number): boolean {
  return time === null || now - time >= pause;
}

/**
 * @description
 * Check if somebody is to be reminded that a tip can be left: once the editor was of use, not long after the last time, not long after they went to leave one,
 * and never if they said so
 *
 * @param record - What is known
 * @param now - The time, in milliseconds since the first of January 1970
 * @returns True if they are, false otherwise
 */
export function isReminderDue(record: ITipRecord, now: number): boolean {
  const { days, isOff, shownAt, tippedAt, uses } = record;

  return !isOff && days >= TIP_DAYS && uses >= TIP_USES && isLongAgo(shownAt, now, TIP_PAUSE) && isLongAgo(tippedAt, now, TIP_THANKS);
}
