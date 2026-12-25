import type { ITextDraw } from "@satd/model";

import type { IScreenLayout } from "../types/layout.type.ts";

import { ELayoutKind, layoutTextDraw, toTextPosition } from "@satd/layout";
import { createTextDraw, EAlignment, EFont, MAX_TEXTURES } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { createLayouter } from "../layout/layouter.helper.ts";
import { getLayoutBounds, getTextDrawBounds, toRect } from "./bounds.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const UNIT = { x: 1920 / 640, y: 1080 / 448 };

/**
 * @description
 * Lay TextDraws out on the screen of the tests
 *
 * @param textdraws - The TextDraws
 * @param hidden - The ids of the ones that are hidden, none unless given
 * @returns Their layout
 */
function layOut(textdraws: ReadonlyArray<ITextDraw>, hidden: ReadonlyArray<string> = []): IScreenLayout {
  return createLayouter().layout(textdraws, new Set(hidden), TEST_FONT_DATA, SCREEN);
}

describe("the bounds of a TextDraw", () => {
  describe("toRect", () => {
    it("should tell a rectangle from its top left corner", () => {
      expect(toRect({ left: 10, top: 20, right: 110, bottom: 70 })).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });

    it("should tell a rectangle that is turned around the right way around", () => {
      expect(toRect({ left: 110, top: 70, right: 10, bottom: 20 })).toEqual({ x: 10, y: 20, width: 100, height: 50 });
    });
  });

  describe("of a sprite or a model preview", () => {
    it("should be the rectangle its position and its text size give it, in the pixels of the screen", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
        const picture = createTextDraw({ id: "a", name: "A", font, text: "hud:radardisc", position: { x: 100, y: 50 }, textSize: { x: 64, y: 32 } });
        const bounds = getTextDrawBounds(picture, layOut([picture]));

        expect(bounds.x).toBeCloseTo(100 * UNIT.x, 3);
        expect(bounds.y).toBeCloseTo(50 * UNIT.y, 3);
        expect(bounds.width).toBeCloseTo(64 * UNIT.x, 3);
        expect(bounds.height).toBeCloseTo(32 * UNIT.y, 3);
      }
    });

    it("should be told from its near side when its text size turns it around", () => {
      const sprite = createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 50 }, textSize: { x: -64, y: -32 } });
      const bounds = getTextDrawBounds(sprite, layOut([sprite]));

      expect(bounds.x).toBeCloseTo(36 * UNIT.x, 3);
      expect(bounds.y).toBeCloseTo(18 * UNIT.y, 3);
      expect(bounds.width).toBeCloseTo(64 * UNIT.x, 3);
      expect(bounds.height).toBeCloseTo(32 * UNIT.y, 3);
    });

    it("should keep its rectangle when the client creates nothing for it", () => {
      const sprite = createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text: `hud:${"x".repeat(900)}`, position: { x: 10, y: 10 }, textSize: { x: 20, y: 20 } });
      const layout = layOut([sprite]);

      expect(layout.layouts.get("a")).toBeNull();
      expect(getTextDrawBounds(sprite, layout).width).toBeCloseTo(20 * UNIT.x, 3);
    });

    it("should keep its rectangle when the game draws it as text for want of a texture slot, and that text shows nothing", () => {
      const sprites = Array.from({ length: MAX_TEXTURES + 1 }, (_, index) => createTextDraw({ id: `s${index}`, name: `s${index}`, font: EFont.SPRITE, text: "hud:radardisc", position: { x: 10, y: 10 }, textSize: { x: 20, y: 20 } }));
      const layout = layOut(sprites);
      const last = sprites[MAX_TEXTURES] as ITextDraw;

      expect(layout.layouts.get(last.id)?.kind).toBe(ELayoutKind.TEXT);
      expect(getTextDrawBounds(last, layout)).toEqual(getTextDrawBounds(sprites[0] as ITextDraw, layout));
    });
  });

  describe("of text", () => {
    it("should be the smallest rectangle that holds everything the game draws of it", () => {
      const text = createTextDraw({ id: "a", name: "A", text: "Hello world", position: { x: 100, y: 50 }, outline: 1 });
      const laid = layoutTextDraw(text, TEST_FONT_DATA, SCREEN);
      const bounds = getTextDrawBounds(text, layOut([text]));

      expect(laid?.bounds).not.toBeNull();
      expect(bounds).toEqual(toRect(laid!.bounds!));
      expect(bounds.x).toBeLessThan(100 * UNIT.x);
      expect(bounds.width).toBeGreaterThan(0);
    });

    it("should be as wide as the widths in force make its letters", () => {
      const narrow = createTextDraw({ id: "a", name: "A", text: "iiiiiiii", shadow: 0 });
      const wide = createTextDraw({ id: "b", name: "B", text: "WWWWWWWW", shadow: 0 });
      const layout = layOut([narrow, wide]);

      expect(getTextDrawBounds(narrow, layout).width).not.toBe(getTextDrawBounds(wide, layout).width);
    });

    it("should grow by a line where the game breaks the text at its text size", () => {
      const one = createTextDraw({ id: "a", name: "A", text: "One two three four five six", textSize: { x: 640, y: 480 } });
      const wrapped = createTextDraw({ id: "b", name: "B", text: "One two three four five six", textSize: { x: 40, y: 480 } });
      const layout = layOut([one, wrapped]);

      expect(getTextDrawBounds(wrapped, layout).height).toBeGreaterThan(getTextDrawBounds(one, layout).height);
    });

    it("should hold its box, with the pixels the game adds on every side", () => {
      const box = createTextDraw({ id: "a", name: "A", text: "_", useBox: true, position: { x: 100, y: 50 }, textSize: { x: 200, y: 0 }, alignment: EAlignment.LEFT });
      const bounds = getTextDrawBounds(box, layOut([box]));

      expect(bounds.x).toBeCloseTo(100 * UNIT.x - 4, 3);
      expect(bounds.x + bounds.width).toBeCloseTo(200 * UNIT.x + 4, 3);
    });

    it("should be a point where the pen would start, for a text the game draws nothing of", () => {
      const empty = createTextDraw({ id: "a", name: "A", text: "", position: { x: 100, y: 50 } });
      const pen = toTextPosition(empty.position, SCREEN);

      expect(getTextDrawBounds(empty, layOut([empty]))).toEqual({ x: pen.x, y: pen.y, width: 0, height: 0 });
    });

    it("should be a point for a text the client creates nothing for", () => {
      const long = createTextDraw({ id: "a", name: "A", text: "x".repeat(900), position: { x: 100, y: 50 } });
      const pen = toTextPosition(long.position, SCREEN);

      expect(getLayoutBounds(long, null, SCREEN)).toEqual({ x: pen.x, y: pen.y, width: 0, height: 0 });
      expect(getTextDrawBounds(long, layOut([long]))).toEqual({ x: pen.x, y: pen.y, width: 0, height: 0 });
    });
  });

  describe("of a TextDraw the layout does not show", () => {
    it("should be where a hidden TextDraw would be", () => {
      const text = createTextDraw({ id: "a", name: "A", text: "Hello", position: { x: 100, y: 50 } });

      expect(getTextDrawBounds(text, layOut([text], ["a"]))).toEqual(getTextDrawBounds(text, layOut([text])));
    });

    it("should lay out by itself a TextDraw that is not in the document yet", () => {
      const text = createTextDraw({ id: "new", name: "New", text: "Hello", position: { x: 100, y: 50 } });

      expect(getTextDrawBounds(text, layOut([]))).toEqual(getTextDrawBounds(text, layOut([text])));
    });
  });
});
