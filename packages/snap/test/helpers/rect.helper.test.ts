import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { getBounds, getEnd, getSize, getStart, toAxisRect } from "../../src/helpers/rect.helper.ts";



describe("getStart", () => {
  it("should read the left side on the x axis and the top on the y axis", () => {
    const rect = { x: 10, y: 20, width: 30, height: 40 };

    expect(getStart(rect, EAxis.X)).toBe(10);
    expect(getStart(rect, EAxis.Y)).toBe(20);
  });
});

describe("getSize", () => {
  it("should read the width on the x axis and the height on the y axis", () => {
    const rect = { x: 10, y: 20, width: 30, height: 40 };

    expect(getSize(rect, EAxis.X)).toBe(30);
    expect(getSize(rect, EAxis.Y)).toBe(40);
  });
});

describe("getEnd", () => {
  it("should read the right side on the x axis and the bottom on the y axis", () => {
    const rect = { x: 10, y: 20, width: 30, height: 40 };

    expect(getEnd(rect, EAxis.X)).toBe(40);
    expect(getEnd(rect, EAxis.Y)).toBe(60);
  });

  it("should be where a rectangle without a size starts", () => {
    const rect = { x: -5, y: 7.5, width: 0, height: 0 };

    expect(getEnd(rect, EAxis.X)).toBe(-5);
    expect(getEnd(rect, EAxis.Y)).toBe(7.5);
  });
});

describe("toAxisRect", () => {
  it("should see a rectangle from left to right on the x axis, and from top to bottom across it", () => {
    expect(toAxisRect({ x: 10, y: 20, width: 30, height: 40 }, EAxis.X)).toEqual({ start: 10, end: 40, crossStart: 20, crossEnd: 60 });
  });

  it("should see a rectangle from top to bottom on the y axis, and from left to right across it", () => {
    expect(toAxisRect({ x: 10, y: 20, width: 30, height: 40 }, EAxis.Y)).toEqual({ start: 20, end: 60, crossStart: 10, crossEnd: 40 });
  });

  it("should see a rectangle without a size as ending where it starts", () => {
    expect(toAxisRect({ x: -5, y: 7.5, width: 0, height: 0 }, EAxis.X)).toEqual({ start: -5, end: -5, crossStart: 7.5, crossEnd: 7.5 });
  });
});

describe("getBounds", () => {
  it("should hold every rectangle, from the leftmost left to the rightmost right and the highest top to the lowest bottom", () => {
    const bounds = getBounds([
      { x: 10, y: 40, width: 20, height: 10 },
      { x: -5, y: 60, width: 10, height: 30 },
      { x: 100, y: 20, width: 50, height: 5 },
    ]);

    expect(bounds).toEqual({ x: -5, y: 20, width: 155, height: 70 });
  });

  it("should hold a rectangle alone in a rectangle like it", () => {
    expect(getBounds([{ x: 3, y: 4, width: 5, height: 6 }])).toEqual({ x: 3, y: 4, width: 5, height: 6 });
  });

  it("should not grow for a rectangle inside another", () => {
    const bounds = getBounds([
      { x: 0, y: 0, width: 100, height: 100 },
      { x: 40, y: 40, width: 10, height: 10 },
    ]);

    expect(bounds).toEqual({ x: 0, y: 0, width: 100, height: 100 });
  });

  it("should hold a rectangle without a width or a height", () => {
    const bounds = getBounds([
      { x: 5, y: 5, width: 0, height: 0 },
      { x: 20, y: 30, width: 0, height: 0 },
    ]);

    expect(bounds).toEqual({ x: 5, y: 5, width: 15, height: 25 });
  });

  it("should return null when there is nothing to hold", () => {
    expect(getBounds([])).toBeNull();
  });

  it("should give a rectangle of its own, not one of those it holds", () => {
    const rect = { x: 3, y: 4, width: 5, height: 6 };

    expect(getBounds([rect])).not.toBe(rect);
  });
});
