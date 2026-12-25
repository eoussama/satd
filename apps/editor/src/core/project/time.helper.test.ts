import { describe, expect, it } from "vitest";

import { formatAge, formatCount, formatTime } from "./time.helper.ts";



const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = 1_800_000_000_000;

describe("how a project is listed", () => {
  it("should tell the day and the time it was edited at, where the user is", () => {
    expect(formatTime(new Date(2026, 11, 25, 21, 14).getTime())).toMatch(/^Dec 25, 2026, 9:14\sPM$/);
  });

  describe("how long ago it was edited", () => {
    it("should be just now for less than a minute", () => {
      expect(formatAge(NOW, NOW)).toBe("just now");
      expect(formatAge(NOW - 59_000, NOW)).toBe("just now");
    });

    it("should be just now for a time that is yet to come", () => {
      expect(formatAge(NOW + HOUR, NOW)).toBe("just now");
    });

    it("should count the minutes, then the hours", () => {
      expect(formatAge(NOW - MINUTE, NOW)).toBe("1 minute ago");
      expect(formatAge(NOW - 5 * MINUTE - 30_000, NOW)).toBe("5 minutes ago");
      expect(formatAge(NOW - 59 * MINUTE, NOW)).toBe("59 minutes ago");
      expect(formatAge(NOW - HOUR, NOW)).toBe("1 hour ago");
      expect(formatAge(NOW - 23 * HOUR, NOW)).toBe("23 hours ago");
    });

    it("should say yesterday, then count the days", () => {
      expect(formatAge(NOW - DAY, NOW)).toBe("yesterday");
      expect(formatAge(NOW - 3 * DAY, NOW)).toBe("3 days ago");
    });

    it("should go on to weeks, months and years", () => {
      expect(formatAge(NOW - 7 * DAY, NOW)).toBe("last week");
      expect(formatAge(NOW - 20 * DAY, NOW)).toBe("2 weeks ago");
      expect(formatAge(NOW - 30 * DAY, NOW)).toBe("last month");
      expect(formatAge(NOW - 200 * DAY, NOW)).toBe("6 months ago");
      expect(formatAge(NOW - 365 * DAY, NOW)).toBe("last year");
      expect(formatAge(NOW - 800 * DAY, NOW)).toBe("2 years ago");
    });
  });

  describe("how many TextDraws it has", () => {
    it("should count them, and say TextDraw for one", () => {
      expect(formatCount(0)).toBe("0 TextDraws");
      expect(formatCount(1)).toBe("1 TextDraw");
      expect(formatCount(2048)).toBe("2048 TextDraws");
    });
  });
});
