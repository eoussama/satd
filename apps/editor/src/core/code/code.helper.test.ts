import { describe, expect, it } from "vitest";

import { findLineStarts, formatLines, getLineAt, toLineRange } from "./code.helper.ts";



describe("the lines of code", () => {
  it("should start after each ending of a line, of any of the three kinds", () => {
    expect(findLineStarts("a\nbc\r\nd\re")).toEqual([0, 2, 6, 8]);
  });

  it("should have no line after an ending that ends the code, and one in code that holds nothing", () => {
    expect(findLineStarts("a\nb\n")).toEqual([0, 2]);
    expect(findLineStarts("a\n\n")).toEqual([0, 2]);
    expect(findLineStarts("")).toEqual([0]);
    expect(findLineStarts("\n")).toEqual([0]);
  });

  it("should be found by a place on them", () => {
    const starts = findLineStarts("ab\ncd\nef");

    expect([0, 1, 2, 3, 5, 6, 7, 99].map(offset => getLineAt(starts, offset))).toEqual([0, 0, 0, 1, 1, 2, 2, 2]);
    expect(getLineAt([0], 5)).toBe(0);
  });

  it("should be found for a stretch, the line it ends on included and not the next", () => {
    const starts = findLineStarts("ab\ncd\nef");

    expect(toLineRange(starts, { start: 1, end: 4 })).toEqual({ start: 0, end: 2 });
    expect(toLineRange(starts, { start: 3, end: 6 })).toEqual({ start: 1, end: 2 });
    expect(toLineRange(starts, { start: 3, end: 3 })).toEqual({ start: 1, end: 2 });
  });
});

describe("a count of lines", () => {
  it("should say one line and many lines", () => {
    expect([formatLines(1), formatLines(96)]).toEqual(["1 line", "96 lines"]);
  });
});
