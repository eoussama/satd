import type { IFontData } from "@satd/fonts";
import type { TAlignment, TTextDrawInit } from "@satd/model";

import type { IRectangle } from "../../src/types/rectangle.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { createTextDraw, EAlignment } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getBoxRectangle } from "../../src/helpers/box.helper.ts";
import { toFontState } from "../../src/helpers/font-state.helper.ts";
import { getPixelsPerUnit, toTextPosition } from "../../src/helpers/screen.helper.ts";



/**
 * @description
 * A screen the size of the canvas, where a unit is a pixel and a letter size of 1 down is a pitch of 9
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The three screens the boxes are checked on
 */
const SCREENS = {
  small: { width: 640, height: 480 },
  medium: { width: 1280, height: 720 },
  large: { width: 1920, height: 1080 },
} as const satisfies Record<string, IScreen>;

/**
 * @description
 * Font data with made-up widths. A box does not read a width, so one plain table does for both.
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from<number>({ length: 208 }).fill(10), unproportional: 10, replacementSpace: 10 },
    { widths: Array.from<number>({ length: 208 }).fill(10), unproportional: 10, replacementSpace: 10 },
  ],
};

/**
 * @description
 * The TextDraw of the reference's example: at (200, 150), with a letter size of 0.3 by 1.5 and a text size of 440,
 * to which a second value of 120 is added for the centered boxes
 */
const EXAMPLE: Partial<TTextDrawInit> = { position: { x: 200, y: 150 }, letterSize: { x: 0.3, y: 1.5 }, textSize: { x: 440, y: 120 } };

/**
 * @description
 * Find the box of a TextDraw whose text breaks into a number of lines
 *
 * @param init - Whatever differs from the defaults
 * @param screen - The screen the box is drawn on
 * @param lineCount - How many lines the text breaks into
 * @returns The rectangle of the box
 */
function boxOf(init: Partial<TTextDrawInit>, screen: IScreen, lineCount: number): IRectangle {
  const textdraw = createTextDraw({ id: "a", name: "a", useBox: true, ...init });
  const state = toFontState(textdraw, DATA, screen);

  invariant(isDefined(state), "the font draws text");

  return getBoxRectangle(state, toTextPosition(textdraw.position, screen), lineCount);
}

/**
 * @description
 * Find the boxes of the reference's TextDraw for one to four lines, in one alignment
 *
 * @param alignment - The side the text is aligned to
 * @param screen - The screen the boxes are drawn on
 * @returns The four rectangles
 */
function boxesOf(alignment: TAlignment, screen: IScreen): Array<IRectangle> {
  return [1, 2, 3, 4].map(lineCount => boxOf({ ...EXAMPLE, alignment }, screen, lineCount));
}

/**
 * @description
 * Make the four rectangles that share three edges and differ in their bottom one
 *
 * @param left - Where their left edge is
 * @param top - Where their top edge is
 * @param right - Where their right edge is
 * @param bottoms - Where the bottom edge of each is
 * @returns The rectangles
 */
function rects(left: number, top: number, right: number, bottoms: ReadonlyArray<number>): Array<IRectangle> {
  return bottoms.map(bottom => ({ left, top, right, bottom }));
}

describe("getBoxRectangle", () => {
  describe("at 640 by 480", () => {
    const bottoms = [179.17855834960938, 193.64283752441406, 208.10711669921875, 222.5714111328125];

    it("should run from the position to the wrap edge for one to four lines aligned to the left", () => {
      expect(boxesOf(EAlignment.LEFT, SCREENS.small)).toEqual(rects(196, 156.714263916015625, 444, bottoms));
    });

    it("should be as wide as the center size around the position for one to four centered lines", () => {
      expect(boxesOf(EAlignment.CENTER, SCREENS.small)).toEqual(rects(136, 156.714263916015625, 264, bottoms));
    });

    it("should run from off the left of the screen to the position for one to four lines aligned to the right", () => {
      expect(boxesOf(EAlignment.RIGHT, SCREENS.small)).toEqual(rects(-4, 156.714263916015625, 204, bottoms));
    });
  });

  describe("at 1280 by 720", () => {
    const bottoms = [266.7678527832031, 288.4642639160156, 310.16070556640625, 331.85711669921875];

    it("should run from the position to the wrap edge for one to four lines aligned to the left", () => {
      expect(boxesOf(EAlignment.LEFT, SCREENS.medium)).toEqual(rects(396, 237.0714111328125, 884, bottoms));
    });

    it("should be as wide as the center size around the position for one to four centered lines", () => {
      expect(boxesOf(EAlignment.CENTER, SCREENS.medium)).toEqual(rects(276, 237.0714111328125, 524, bottoms));
    });

    it("should run from off the left of the screen to the position for one to four lines aligned to the right", () => {
      expect(boxesOf(EAlignment.RIGHT, SCREENS.medium)).toEqual(rects(-4, 237.0714111328125, 404, bottoms));
    });
  });

  describe("at 1920 by 1080", () => {
    const bottoms = [398.1517639160156, 430.6964111328125, 463.2410583496094, 495.78570556640625];

    it("should run from the position to the wrap edge for one to four lines aligned to the left", () => {
      expect(boxesOf(EAlignment.LEFT, SCREENS.large)).toEqual(rects(596, 357.60711669921875, 1324, bottoms));
    });

    it("should be as wide as the center size around the position for one to four centered lines", () => {
      expect(boxesOf(EAlignment.CENTER, SCREENS.large)).toEqual(rects(416, 357.60711669921875, 784, bottoms));
    });

    it("should run from off the left of the screen to the position for one to four lines aligned to the right", () => {
      expect(boxesOf(EAlignment.RIGHT, SCREENS.large)).toEqual(rects(-4, 357.60711669921875, 604, bottoms));
    });
  });

  it("should give the boxes of the reference's example of three lines", () => {
    const small = boxOf(EXAMPLE, SCREENS.small, 3);
    const large = boxOf(EXAMPLE, SCREENS.large, 3);

    expect(small.left).toBe(196);
    expect(small.right).toBe(444);
    expect(small.top).toBeCloseTo(156.714, 3);
    expect(small.bottom).toBeCloseTo(208.107, 3);
    expect(small.bottom - small.top).toBeCloseTo(51.393, 3);
    expect(large.left).toBe(596);
    expect(large.right).toBe(1324);
    expect(large.top).toBeCloseTo(357.607, 3);
    expect(large.bottom).toBeCloseTo(463.241, 3);
    expect(large.bottom - large.top).toBeCloseTo(105.634, 3);
  });

  it("should pad by 4 real pixels on every side, whatever the screen", () => {
    for (const screen of Object.values(SCREENS)) {
      const position = toTextPosition({ x: 200, y: 150 }, screen);
      const box = boxOf(EXAMPLE, screen, 0);

      expect(box.left).toBe(position.x - 4);
      expect(box.top).toBe(Math.fround(position.y - 4));
      expect(box.right).toBe(440 * screen.width / 640 + 4);
      expect(box.bottom).toBe(Math.fround(position.y + 4));
    }
  });

  it("should pad by the units of the reference's table, which shrink as the screen grows", () => {
    const paddings = [{ width: 640, height: 448 }, SCREENS.small, SCREENS.large].map((screen) => {
      const position = toTextPosition({ x: 200, y: 150 }, screen);
      const box = boxOf(EXAMPLE, screen, 0);
      const unit = getPixelsPerUnit(screen);

      return [(position.x - box.left) / unit.x, (position.y - box.top) / unit.y];
    });

    expect(paddings[0]).toEqual([4, 4]);
    expect(paddings[1]?.[0]).toBe(4);
    expect(paddings[1]?.[1]).toBeCloseTo(3.73, 2);
    expect(paddings[2]?.[0]).toBeCloseTo(1.33, 2);
    expect(paddings[2]?.[1]).toBeCloseTo(1.66, 2);
  });

  it("should be a given number of units high for the letter size the reference's formula gives", () => {
    for (const screen of Object.values(SCREENS)) {
      const unit = getPixelsPerUnit(screen);
      const letterY = 20 / 9 - 8 / (9 * unit.y);
      const box = boxOf({ position: { x: 100, y: 100 }, letterSize: { x: 0.5, y: letterY }, textSize: { x: 300, y: 0 } }, screen, 1);

      expect((box.bottom - box.top) / unit.y).toBeCloseTo(20, 3);
    }

    expect(8 / (9 * getPixelsPerUnit(SCREENS.small).y)).toBeCloseTo(0.83, 2);
    expect(8 / (9 * getPixelsPerUnit(SCREENS.large).y)).toBeCloseTo(0.37, 2);
  });

  it("should work out by hand on a screen the size of the canvas", () => {
    const init = { position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, textSize: { x: 300, y: 60 } };

    expect(boxOf({ ...init, alignment: EAlignment.LEFT }, CANVAS, 2)).toEqual({ left: 96, top: 46, right: 304, bottom: 72 });
    expect(boxOf({ ...init, alignment: EAlignment.CENTER }, CANVAS, 2)).toEqual({ left: 66, top: 46, right: 134, bottom: 72 });
    expect(boxOf({ ...init, alignment: EAlignment.RIGHT }, CANVAS, 2)).toEqual({ left: -4, top: 46, right: 104, bottom: 72 });
  });

  it("should be 8 pixels high for a text that breaks into no lines", () => {
    const box = boxOf(EXAMPLE, SCREENS.large, 0);

    expect(box).toEqual({ left: 596, top: 357.60711669921875, right: 1324, bottom: 365.60711669921875 });
    expect(box.bottom - box.top).toBe(8);
  });

  it("should be one pitch and 8 pixels high for the one line of an underscore", () => {
    const box = boxOf({ position: { x: 100, y: 100 }, letterSize: { x: 0.48, y: 1.12 }, textSize: { x: 300, y: 0 } }, SCREENS.large, 1);

    expect(box).toEqual({ left: 296, top: 237.0714111328125, right: 904, bottom: 269.37139892578125 });
    expect(box.bottom - box.top).toBeCloseTo(24.3 + 8, 4);
  });

  it("should not check that its left edge lies left of its right one", () => {
    expect(boxOf({ ...EXAMPLE, position: { x: 400, y: 150 }, textSize: { x: 200, y: 0 } }, SCREENS.large, 1)).toEqual({
      left: 1196,
      top: 357.60711669921875,
      right: 604,
      bottom: 398.1517639160156,
    });
  });

  it("should turn a centered box around for a center size below zero", () => {
    const init = { position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, textSize: { x: 300, y: -60 }, alignment: EAlignment.CENTER };

    expect(boxOf(init, CANVAS, 1)).toEqual({ left: 126, top: 46, right: 74, bottom: 63 });
  });

  it("should put its bottom above its top for a letter size below zero", () => {
    const init = { position: { x: 100, y: 50 }, letterSize: { x: 1, y: -1 }, textSize: { x: 300, y: 60 } };

    expect(boxOf(init, CANVAS, 3)).toEqual({ left: 96, top: 46, right: 304, bottom: 27 });
  });

  it("should count the lines in one byte, so that 256 lines are none and 257 are one", () => {
    expect(boxOf(EXAMPLE, SCREENS.large, 255).bottom).toBe(8664.4921875);
    expect(boxOf(EXAMPLE, SCREENS.large, 256)).toEqual(boxOf(EXAMPLE, SCREENS.large, 0));
    expect(boxOf(EXAMPLE, SCREENS.large, 257)).toEqual(boxOf(EXAMPLE, SCREENS.large, 1));
  });

  it("should follow the limit and not the alignment's other value of the text size", () => {
    const wide = { ...EXAMPLE, textSize: { x: 440, y: 9999 } };
    const narrow = { ...EXAMPLE, textSize: { x: 9999, y: 120 } };

    expect(boxOf({ ...wide, alignment: EAlignment.LEFT }, SCREENS.large, 1)).toEqual(boxOf({ ...EXAMPLE, alignment: EAlignment.LEFT }, SCREENS.large, 1));
    expect(boxOf({ ...narrow, alignment: EAlignment.CENTER }, SCREENS.large, 1)).toEqual(boxOf({ ...EXAMPLE, alignment: EAlignment.CENTER }, SCREENS.large, 1));
    expect(boxOf({ ...wide, alignment: EAlignment.RIGHT }, SCREENS.large, 1)).toEqual(boxOf({ ...narrow, alignment: EAlignment.RIGHT }, SCREENS.large, 1));
  });
});
