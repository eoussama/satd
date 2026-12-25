import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { IResizeContext } from "../types/resize.type.ts";

import { ELayoutKind } from "@satd/layout";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { EHandle } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { layOut } from "../../test/layout.ts";
import { createRandom } from "../../test/random.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { getFrameRect, getResizeFrame } from "./frame.helper.ts";
import { getGroupMargin, readScaled, scaleTextDraw, settleGroup, toScale } from "./scale.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const UNIT = { x: 1920 / 640, y: 1080 / 448 };
const CONTEXT: IResizeContext = { screen: SCREEN, data: TEST_FONT_DATA, step: null };

// A frame around everything the tests scale, and larger than it.
const GROUP: IRect = { x: 300, y: 200, width: 1000, height: 600 };

/**
 * @description
 * Tell the rectangle a TextDraw is seen in
 *
 * @param textdraw - The TextDraw
 * @returns The rectangle, in world units
 */
function seen(textdraw: ITextDraw): IRect {
  return getTextDrawBounds(textdraw, layOut([textdraw], { data: TEST_FONT_DATA }));
}

/**
 * @description
 * Tell the rectangle of a picture or of a box, which letters can stick out of
 *
 * @param textdraw - The picture or the box
 * @returns The rectangle, in world units
 */
function boxOf(textdraw: ITextDraw): IRect {
  return getFrameRect(getResizeFrame(textdraw, layOut([textdraw], { data: TEST_FONT_DATA }))!);
}

/**
 * @description
 * Scale a TextDraw for a rectangle to become another
 *
 * @param textdraw - The TextDraw
 * @param to - What the rectangle becomes
 * @param from - The rectangle, the frame of the tests unless given
 * @returns The scaled TextDraw
 */
function scale(textdraw: ITextDraw, to: IRect, from: IRect = GROUP): ITextDraw {
  const scaled = readScaled(textdraw, layOut([textdraw], { data: TEST_FONT_DATA }));

  // Beside others, unless the rectangle is its own.
  return scaleTextDraw(scaled, toScale(from === GROUP ? [] : [scaled], from, to), CONTEXT);
}

/**
 * @description
 * Tell where a rectangle is once the frame of the tests became another
 *
 * @param rect - The rectangle
 * @param to - What the frame becomes
 * @returns The rectangle, scaled as a picture would be
 */
function carried(rect: IRect, to: IRect): IRect {
  const [across, down] = [to.width / GROUP.width, to.height / GROUP.height];

  return { x: to.x + (rect.x - GROUP.x) * across, y: to.y + (rect.y - GROUP.y) * down, width: rect.width * across, height: rect.height * down };
}

/**
 * @description
 * Check that a rectangle is the one that was asked for, up to what the rounding of the numbers behind it comes to
 *
 * @param is - The rectangle
 * @param wanted - The one that was asked for
 * @param most - How far off an edge may be, in pixels
 */
function expectNear(is: IRect, wanted: IRect, most: number): void {
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(Math.abs(is[key] - wanted[key])).toBeLessThan(most);
  }
}

/**
 * @description
 * Count the lines of a text
 *
 * @param textdraw - The text
 * @returns What each of its lines says, in bytes
 */
function lines(textdraw: ITextDraw): Array<number> {
  const layout = layOut([textdraw], { data: TEST_FONT_DATA }).layouts.get(textdraw.id);

  return layout?.kind === ELayoutKind.TEXT ? layout.lines.map(line => line.bytes.length) : [];
}

const text = (init: Partial<ITextDraw> = {}): ITextDraw => createTextDraw({ id: "a", name: "A", text: "Hello world", position: { x: 200, y: 120 }, letterSize: { x: 0.4, y: 1.6 }, shadow: 0, ...init });

describe("what is scaled together", () => {
  describe("what is seen of one", () => {
    it("should have its edges where the scale takes them, and its lines as they were", () => {
      const random = createRandom(3);
      const pick = <T>(items: ReadonlyArray<T>): T => items[Math.floor(random() * items.length)] as T;
      const long = "A longer line of plain text that wraps once or twice";

      for (let round = 0; round < 240; round++) {
        const alignment = pick([EAlignment.LEFT, EAlignment.CENTER]);
        const x = Math.round(170 + random() * 60);
        const width = Math.round(60 + random() * 60);
        const room = alignment === EAlignment.CENTER ? { x: 1280, y: width } : { x: x + width, y: 1280 };
        const base = { alignment, position: { x, y: Math.round(100 + random() * 60) }, outline: pick([0, 1, 2]), shadow: pick([0, 1]), letterSize: { x: 0.2 + Math.round(random() * 20) / 100, y: 1 + Math.round(random() * 10) / 10 } };

        const boxes = [
          text({ ...base, text: "_", useBox: true, textSize: room }),
          text({ ...base, text: "Text", letterSize: { x: 0, y: 3 }, useBox: true, textSize: room }),
          text({ ...base, text: "Text", useBox: true, textSize: room }),
          text({ ...base, font: EFont.SPRITE, text: "hud:radardisc", textSize: { x: width, y: 40 } }),
          text({ ...base, font: EFont.PREVIEW, position: { x: x + width, y: 140 }, textSize: { x: -width, y: -40 } }),
        ];
        const letters = [text({ ...base }), text({ ...base, text: long, textSize: room })];
        const to = { x: 300 + random() * 100, y: 200 + random() * 100, width: 700 + random() * 700, height: 500 + random() * 300 };

        // What has edges of its own goes where they do, wherever it is in the frame.
        const boxed = pick(boxes);

        expectNear(boxOf(scale(boxed, to)), carried(boxOf(boxed), to), 0.125);

        // Letters are where the frame around them is. The last decimal of their size comes to most of a pixel over a long line.
        const written = pick(letters);
        const wanted = carried(seen(written), to);
        const scaled = scale(written, wanted, seen(written));

        expectNear(seen(scaled), wanted, 0.75);
        expect(lines(scaled)).toEqual(lines(written));
      }
    });

    it("should have lines that wrap in a box break where they did, though the pixels around the box do not grow", () => {
      const random = createRandom(5);

      for (let round = 0; round < 60; round++) {
        const textdraw = text({ text: "A longer line of plain text that wraps once or twice in its box", useBox: true, textSize: { x: 260 + random() * 100, y: 0 }, letterSize: { x: 0.2 + random() * 0.3, y: 1.2 } });

        expect(lines(scale(textdraw, { ...GROUP, width: 500 + random() * 1200, height: 700 }))).toEqual(lines(textdraw));
      }
    });

    it("should have a word that was a hair too wide for the end of a line stay out of it", () => {
      const before = text({ text: "One two three four five", textSize: { x: 277.995, y: 1280 } });
      const after = scale(before, { ...GROUP, width: 1150 });

      expect(lines(before)).toEqual([8, 11, 4]);
      expect(lines(after)).toEqual(lines(before));
      expect(after.letterSize.x).toBeCloseTo(0.46, 2);
    });

    it("should have the right side of the box of a text aligned to the right where the scale takes it, and start where the screen does", () => {
      const box = text({ alignment: EAlignment.RIGHT, useBox: true, position: { x: 300, y: 120 } });
      const to = { ...GROUP, width: 800 };
      const [is, wanted] = [seen(scale(box, to)), carried(seen(box), to)];

      expect(is.x).toBe(seen(box).x);
      expect(is.x + is.width).toBeCloseTo(wanted.x + wanted.width, 0);
    });

    it("should stop at the left of the screen where letters aligned to the right would break into more lines", () => {
      const right = text({ alignment: EAlignment.RIGHT, position: { x: 150, y: 120 } });

      // Five times as wide about their right side, which is at 450.
      const grown = scale(right, { x: 450 - 150 * 5, y: 200, width: 5000, height: 600 });

      expect(lines(grown)).toEqual([11]);
      expect(seen(grown).x).toBeGreaterThanOrEqual(0);
    });

    it("should be no thinner than the pixels the game adds around a box with letters in it, and not turned around", () => {
      const box = scale(text({ useBox: true, textSize: { x: 300, y: 0 } }), { ...GROUP, width: 5 });

      expect(box.textSize.x).toBeGreaterThan(box.position.x);
      expect(box.letterSize.x).toBeGreaterThan(0);
    });
  });

  describe("its numbers", () => {
    it("should be left alone on an axis nothing is scaled on", () => {
      const odd = text({ position: { x: 200.123456, y: 120.123456 }, letterSize: { x: 0.412345, y: 1.612345 }, textSize: { x: 333.123456, y: 0 } });
      const wide = scale(odd, { ...GROUP, width: 1500 });
      const tall = scale(odd, { ...GROUP, height: 900 });

      expect([wide.position.y, wide.letterSize.y]).toEqual([odd.position.y, odd.letterSize.y]);
      expect([tall.position.x, tall.letterSize.x, tall.textSize.x]).toEqual([odd.position.x, odd.letterSize.x, odd.textSize.x]);
    });

    it("should be the very same TextDraw where nothing is scaled", () => {
      const textdraw = text();

      expect(scale(textdraw, GROUP)).toBe(textdraw);
    });

    it("should be alike for texts that had one letter size, whatever each says and whether it has a box", () => {
      const to = { ...GROUP, width: 1547, height: 911 };
      const sizes = [text(), text({ text: "Another one, longer" }), text({ alignment: EAlignment.RIGHT, position: { x: 400, y: 120 } }), text({ useBox: true, textSize: { x: 400, y: 0 } })].map(textdraw => scale(textdraw, to).letterSize.x);

      expect(new Set(sizes).size).toBe(1);
      expect(sizes[0]).toBeCloseTo(0.4 * 1.547, 4);
    });

    it("should read well", () => {
      const scaled = scale(text({ useBox: true, textSize: { x: 300, y: 0 } }), { ...GROUP, width: 2000, height: 1200 });

      // Its box starts 4 pixels before its text, and that much does not grow.
      expect(scaled.position.x).toBeCloseTo((300 + (200 * UNIT.x - 4 - 300) * 2 + 4) / UNIT.x, 2);
      expect(String(Number(scaled.position.x.toFixed(4))).length).toBeLessThanOrEqual(6);
    });

    it("should have letters of four decimals at most", () => {
      const { letterSize } = scale(text(), { ...GROUP, width: 1234.5678, height: 777.7777 });

      expect(letterSize).toEqual({ x: Math.fround(0.4938), y: Math.fround(2.0741) });
    });

    it("should be back once it is scaled back", () => {
      for (const textdraw of [text(), text({ useBox: true, textSize: { x: 300, y: 0 } }), text({ alignment: EAlignment.CENTER, textSize: { x: 1280, y: 200 }, useBox: true }), text({ font: EFont.SPRITE, textSize: { x: 40, y: 30 } })]) {
        const to = { x: 300, y: 200, width: 1370, height: 810 };
        const back = scale(scale(textdraw, to), GROUP, to);

        expect(back.position.x).toBeCloseTo(textdraw.position.x, 1);
        expect(back.letterSize.x).toBeCloseTo(textdraw.letterSize.x, 2);
        expect(back.letterSize.y).toBeCloseTo(textdraw.letterSize.y, 2);
        expect(back.textSize.x).toBeCloseTo(textdraw.textSize.x, 1);
      }
    });

    it("should keep two pictures side by side that were", () => {
      const left = text({ font: EFont.SPRITE, position: { x: 150, y: 100 }, textSize: { x: 33, y: 20 } });
      const right = { ...left, position: { x: 183, y: 100 } };
      const to = { ...GROUP, width: 777 };
      const [first, second] = [scale(left, to), scale(right, to)];

      expect(Math.fround(first.position.x + first.textSize.x)).toBeCloseTo(second.position.x, 4);
    });

    it("should scale where a click lands of a text that can be clicked, and leave the number alone where nobody set it", () => {
      const button = text({ selectable: true, textSize: { x: 300, y: 20 } });

      expect(scale(button, { ...GROUP, height: 1200 }).textSize.y).toBe(40);
      expect(scale({ ...button, selectable: false }, { ...GROUP, height: 1200 }).textSize.y).toBe(20);
      expect(scale(text({ selectable: true }), { ...GROUP, height: 1200 }).textSize).toEqual(text().textSize);
    });

    it("should leave the letters of a box alone that has nothing to read, across the screen", () => {
      expect(scale(text({ text: "_", useBox: true, letterSize: { x: 0.5, y: 4 }, textSize: { x: 300, y: 0 } }), { ...GROUP, width: 2000 }).letterSize.x).toBe(0.5);
    });

    it("should move a TextDraw the game draws nothing of along", () => {
      expect(scale(text({ text: "" }), { ...GROUP, x: 400, width: 1100 }).position.x).toBeCloseTo((400 + 300 * 1.1) / UNIT.x, 2);
    });
  });

  describe("the rectangle around them", () => {
    const group = { x: 100, y: 100, width: 200, height: 100 };
    const nowhere = { x: 0, y: 0 };
    const caught = { x: false, y: false };
    const step = { ...CONTEXT, screen: { width: 640, height: 448 }, step: 1 };

    it("should have its dragged edge where the number behind it is round", () => {
      const change = { handle: EHandle.RIGHT, rect: { ...group, width: 231.7 }, keepRatio: false, fromCenter: false, caught };

      expect(settleGroup(group, change, nowhere, step)).toEqual({ ...group, width: expect.closeTo(232, 9) });
      expect(settleGroup(group, change, { x: 0.25, y: 0 }, step).width).toBeCloseTo(231.25, 9);
      expect(settleGroup(group, change, nowhere, { ...step, step: null }).width).toBeCloseTo(231.7, 9);
    });

    it("should be left where it caught", () => {
      const change = { handle: EHandle.RIGHT, rect: { ...group, width: 231.7 }, keepRatio: false, fromCenter: false, caught: { x: true, y: false } };

      expect(settleGroup(group, change, nowhere, step).width).toBeCloseTo(231.7, 9);
    });

    it("should stay what it was on an axis the drag does nothing on, on a round place or not", () => {
      const odd = { x: 100.3, y: 100.7, width: 200.1, height: 99.9 };

      expect(settleGroup(odd, { handle: EHandle.BOTTOM_RIGHT, rect: { ...odd, width: 250 }, keepRatio: false, fromCenter: false, caught }, nowhere, step)).toMatchObject({ y: 100.7, height: 99.9 });
      expect(toScale([], odd, { ...odd, width: 250 }).y).toBeNull();
    });

    it("should not be turned around", () => {
      const past = { handle: EHandle.LEFT, rect: { x: 340, y: 100, width: -40, height: 100 }, keepRatio: false, fromCenter: false, caught };

      expect(settleGroup(group, past, nowhere, step)).toEqual({ x: 299, y: 100, width: 1, height: 100 });
    });

    it("should be scaled alike on both axes with the ratio kept, and from the middle", () => {
      const change = { handle: EHandle.RIGHT, rect: { x: 100, y: 75, width: 300, height: 150 }, keepRatio: true, fromCenter: false, caught };

      expect(settleGroup(group, change, nowhere, step)).toEqual({ x: 100, y: 75, width: 300, height: 150 });
      expect(settleGroup(group, { ...change, fromCenter: true }, nowhere, step)).toEqual({ x: 50, y: 75, width: 300, height: 150 });
    });

    it("should leave the outline of the letters at an edge out of what is scaled", () => {
      const outlined = text({ outline: 2 });
      const scaled = readScaled(outlined, layOut([outlined], { data: TEST_FONT_DATA }));
      const own = seen(outlined);

      // Two units on each side.
      expect(toScale([scaled], own, { ...own, width: own.width * 2 }).x?.factor).toBeCloseTo((own.width * 2 - 4 * UNIT.x) / (own.width - 4 * UNIT.x), 4);
    });

    it("should tell how far what is seen at an edge is from the number behind it", () => {
      const box = text({ useBox: true, textSize: { x: 300, y: 0 } });
      const sprite = text({ id: "b", font: EFont.SPRITE, position: { x: 100, y: 120 }, textSize: { x: 40, y: 30 } });
      const layout = layOut([box, sprite], { data: TEST_FONT_DATA });
      const both = [readScaled(box, layout), readScaled(sprite, layout)];

      expect(getGroupMargin(both, "x", 1)).toBe(4);
      expect(getGroupMargin(both, "x", -1)).toBe(0);
      expect(getGroupMargin(both, "y", -1)).toBe(-4);
    });
  });
});
