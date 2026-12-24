import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { getBounds, getSize } from "../../src/helpers/rect.helper.ts";



describe("getSize", () => {
  it("should read the width on the x axis and the height on the y axis", () => {
    const rect = { x: 10, y: 20, width: 30, height: 40 };

    expect(getSize(rect, EAxis.X)).toBe(30);
    expect(getSize(rect, EAxis.Y)).toBe(40);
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
