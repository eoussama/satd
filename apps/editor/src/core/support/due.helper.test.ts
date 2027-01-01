import type { ITipRecord } from "../types/support.type.ts";

import { describe, expect, it } from "vitest";

import { DAY, NEW_TIP_RECORD, TIP_DAYS, TIP_MEMORY, TIP_PAUSE, TIP_THANKS, TIP_USES } from "../consts/support.const.ts";
import { countDay, countUse, isReminderDue, toDay } from "./due.helper.ts";



/**
 * @description
 * A day at noon, where the user is
 */
const NOON = new Date(2027, 0, 10, 12).getTime();

/**
 * @description
 * What is known once the editor was of use
 */
const USED: ITipRecord = { ...NEW_TIP_RECORD, day: toDay(NOON), days: TIP_DAYS, uses: TIP_USES };

describe("the days the editor is used on", () => {
  it("should go up by one with midnight where the user is, also on a day that is an hour shorter or longer", () => {
    for (let index = 0; index < 400; index++) {
      const midnight = new Date(2027, 0, 10 + index);

      expect(toDay(midnight.getTime())).toBe(toDay(NOON) + index);
      expect(toDay(new Date(2027, 0, 11 + index).getTime() - 1)).toBe(toDay(NOON) + index);
    }
  });

  it("should be counted once each, up to as many as are asked for, with the last one noted all the same", () => {
    let record: ITipRecord = NEW_TIP_RECORD;

    record = countDay(record, NOON);

    expect(record).toEqual({ ...NEW_TIP_RECORD, day: toDay(NOON), days: 1 });
    expect(countDay(record, NOON + 60_000)).toBe(record);

    for (let index = 1; index < TIP_DAYS + 3; index++) {
      record = countDay(record, NOON + index * 9 * DAY);

      expect(record).toEqual({ ...NEW_TIP_RECORD, day: toDay(NOON) + index * 9, days: Math.min(index + 1, TIP_DAYS) });
    }
  });

  it("should not count a day again that somebody comes back to who travels", () => {
    const record = countDay(NEW_TIP_RECORD, NOON);

    expect(countDay(record, NOON - DAY)).toBe(record);
  });

  it("should be counted anew where the clock was set back, or forward by years, with what was answered as it was", () => {
    const record: ITipRecord = { ...USED, isOff: true, shownAt: 5, tippedAt: 6 };

    for (const time of [NOON - 2 * DAY, NOON - 3000 * DAY, NOON + (TIP_MEMORY + 1) * DAY, NOON + 3000 * DAY]) {
      expect(countDay(record, time)).toEqual({ ...record, day: toDay(time), days: 1, uses: 0 });
    }

    expect(countDay(record, NOON + TIP_MEMORY * DAY)).toEqual({ ...record, day: toDay(NOON) + TIP_MEMORY });
  });
});

describe("how often something is taken out of the editor", () => {
  it("should be counted with the day it is done on, up to as often as is asked for", () => {
    let record: ITipRecord = NEW_TIP_RECORD;

    for (let uses = 1; uses <= TIP_USES; uses++) {
      record = countUse(record, NOON);

      expect(record).toEqual({ ...NEW_TIP_RECORD, day: toDay(NOON), days: 1, uses });
    }

    expect(countUse(record, NOON)).toBe(record);
  });
});

describe("whether somebody is reminded of a tip", () => {
  it("should be so once the editor was used on enough days and something was taken out of it often enough, and not before", () => {
    expect(isReminderDue(NEW_TIP_RECORD, NOON)).toBe(false);
    expect(isReminderDue({ ...USED, days: TIP_DAYS - 1 }, NOON)).toBe(false);
    expect(isReminderDue({ ...USED, uses: TIP_USES - 1 }, NOON)).toBe(false);
    expect(isReminderDue(USED, NOON)).toBe(true);
  });

  it("should be so again only a while after the last time, and a longer one after somebody went to leave a tip", () => {
    expect(isReminderDue({ ...USED, shownAt: NOON }, NOON + TIP_PAUSE - 1)).toBe(false);
    expect(isReminderDue({ ...USED, shownAt: NOON }, NOON + TIP_PAUSE)).toBe(true);
    expect(isReminderDue({ ...USED, tippedAt: NOON }, NOON + TIP_THANKS - 1)).toBe(false);
    expect(isReminderDue({ ...USED, tippedAt: NOON }, NOON + TIP_THANKS)).toBe(true);
    expect(isReminderDue({ ...USED, shownAt: NOON, tippedAt: NOON }, NOON + TIP_PAUSE)).toBe(false);
  });

  it("should never be so for somebody who said not to be", () => {
    expect(isReminderDue({ ...USED, isOff: true }, NOON + 3000 * DAY)).toBe(false);
  });

  it("should not be so where what was done is still to come by a clock that was set back", () => {
    expect(isReminderDue({ ...USED, shownAt: NOON + 3000 * DAY }, NOON)).toBe(false);
    expect(isReminderDue({ ...USED, tippedAt: NOON + 1 }, NOON)).toBe(false);
  });

  it("should not be so for somebody whose clock was set forward by years, until the editor was used as much again", () => {
    let now = NOON + 3000 * DAY;
    let record = countUse({ ...USED, shownAt: NOON }, now);

    expect(isReminderDue(record, now)).toBe(false);

    for (let index = 1; index < TIP_DAYS; index++) {
      now += DAY;
      record = countUse(record, now);

      expect(isReminderDue(record, now)).toBe(index === TIP_DAYS - 1);
    }
  });
});
