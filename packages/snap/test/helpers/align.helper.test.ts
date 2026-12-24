import type { IRect } from "../../src/types/rect.type.ts";

import { describe, expect, it } from "vitest";

import { ERectAlignment } from "../../src/enums/rect-alignment.enum.ts";
import { alignRects } from "../../src/helpers/align.helper.ts";



/**
 * @description
 * Three rectangles of three sizes, none of which shares a side or a center with another.
 * Their bounds run from 10 to 110 across and from 20 to 100 down.
 */
const RECTS: ReadonlyArray<IRect> = [
  { x: 10, y: 40, width: 20, height: 10 },
  { x: 50, y: 20, width: 60, height: 30 },
  { x: 30, y: 80, width: 40, height: 20 },
];

/**
 * @description
 * The game's screen, which none of the rectangles touches the edges of
 */
const SCREEN: IRect = { x: 0, y: 0, width: 640, height: 448 };

describe("alignRects", () => {
  it("should bring every left side to the left of the bounds", () => {
    expect(alignRects(RECTS, ERectAlignment.LEFT)).toEqual([{ x: 10, y: 40 }, { x: 10, y: 20 }, { x: 10, y: 80 }]);
  });

  it("should bring every center to the center of the bounds", () => {
    expect(alignRects(RECTS, ERectAlignment.CENTER)).toEqual([{ x: 50, y: 40 }, { x: 30, y: 20 }, { x: 40, y: 80 }]);
  });

  it("should bring every right side to the right of the bounds", () => {
    expect(alignRects(RECTS, ERectAlignment.RIGHT)).toEqual([{ x: 90, y: 40 }, { x: 50, y: 20 }, { x: 70, y: 80 }]);
  });

  it("should bring every top to the top of the bounds", () => {
    expect(alignRects(RECTS, ERectAlignment.TOP)).toEqual([{ x: 10, y: 20 }, { x: 50, y: 20 }, { x: 30, y: 20 }]);
  });

  it("should bring every middle to the middle of the bounds", () => {
    expect(alignRects(RECTS, ERectAlignment.MIDDLE)).toEqual([{ x: 10, y: 55 }, { x: 50, y: 45 }, { x: 30, y: 50 }]);
  });

  it("should bring every bottom to the bottom of the bounds", () => {
    expect(alignRects(RECTS, ERectAlignment.BOTTOM)).toEqual([{ x: 10, y: 90 }, { x: 50, y: 70 }, { x: 30, y: 80 }]);
  });

  it("should align to a frame instead of the bounds when it is given one", () => {
    expect(alignRects(RECTS, ERectAlignment.LEFT, SCREEN)).toEqual([{ x: 0, y: 40 }, { x: 0, y: 20 }, { x: 0, y: 80 }]);
    expect(alignRects(RECTS, ERectAlignment.CENTER, SCREEN)).toEqual([{ x: 310, y: 40 }, { x: 290, y: 20 }, { x: 300, y: 80 }]);
    expect(alignRects(RECTS, ERectAlignment.RIGHT, SCREEN)).toEqual([{ x: 620, y: 40 }, { x: 580, y: 20 }, { x: 600, y: 80 }]);
    expect(alignRects(RECTS, ERectAlignment.TOP, SCREEN)).toEqual([{ x: 10, y: 0 }, { x: 50, y: 0 }, { x: 30, y: 0 }]);
    expect(alignRects(RECTS, ERectAlignment.MIDDLE, SCREEN)).toEqual([{ x: 10, y: 219 }, { x: 50, y: 209 }, { x: 30, y: 214 }]);
    expect(alignRects(RECTS, ERectAlignment.BOTTOM, SCREEN)).toEqual([{ x: 10, y: 438 }, { x: 50, y: 418 }, { x: 30, y: 428 }]);
  });

  it("should align to a frame that starts away from the origin", () => {
    const frame = { x: 100, y: 200, width: 50, height: 60 };

    expect(alignRects(RECTS, ERectAlignment.RIGHT, frame)).toEqual([{ x: 130, y: 40 }, { x: 90, y: 20 }, { x: 110, y: 80 }]);
    expect(alignRects(RECTS, ERectAlignment.MIDDLE, frame)).toEqual([{ x: 10, y: 225 }, { x: 50, y: 215 }, { x: 30, y: 220 }]);
  });

  it("should let a rectangle wider than the frame stick out of it evenly when centered", () => {
    const frame = { x: 0, y: 0, width: 100, height: 100 };

    expect(alignRects([{ x: 7, y: 7, width: 300, height: 20 }], ERectAlignment.CENTER, frame)).toEqual([{ x: -100, y: 7 }]);
  });

  it("should leave a rectangle alone where it is, since it is its own bounds", () => {
    const rect = { x: 12.5, y: -3, width: 7, height: 9 };

    for (const alignment of Object.values(ERectAlignment)) {
      expect(alignRects([rect], alignment)).toEqual([{ x: 12.5, y: -3 }]);
    }
  });

  it("should leave a rectangle already on the line exactly where it is, whatever noise the sums carry", () => {
    const rect = { x: 0.1, y: 0.1, width: 0.2, height: 0.2 };
    const centered = { x: 0.3, y: 0.3, width: 0.1, height: 0.1 };
    const around = { x: 0.1, y: 0.1, width: 0.5, height: 0.5 };

    expect(alignRects([rect], ERectAlignment.RIGHT)).toEqual([{ x: 0.1, y: 0.1 }]);
    expect(alignRects([rect], ERectAlignment.BOTTOM)).toEqual([{ x: 0.1, y: 0.1 }]);
    expect(alignRects([centered, around], ERectAlignment.CENTER)).toEqual([{ x: 0.3, y: 0.3 }, { x: 0.1, y: 0.1 }]);
    expect(alignRects([centered, around], ERectAlignment.MIDDLE)).toEqual([{ x: 0.3, y: 0.3 }, { x: 0.1, y: 0.1 }]);
  });

  it("should put a left side or a top exactly on the line", () => {
    const [first] = alignRects([{ x: 0.7, y: 0.7, width: 1, height: 1 }], ERectAlignment.LEFT, { x: 0.1, y: 0.3, width: 5, height: 5 });
    const [second] = alignRects([{ x: 0.7, y: 0.7, width: 1, height: 1 }], ERectAlignment.TOP, { x: 0.1, y: 0.3, width: 5, height: 5 });

    expect(first).toEqual({ x: 0.1, y: 0.7 });
    expect(second).toEqual({ x: 0.7, y: 0.3 });
  });

  it("should return nothing when there is nothing to align", () => {
    expect(alignRects([], ERectAlignment.LEFT)).toEqual([]);
    expect(alignRects([], ERectAlignment.LEFT, SCREEN)).toEqual([]);
  });
});
