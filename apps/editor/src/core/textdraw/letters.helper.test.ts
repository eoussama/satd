import type { IPlacedGlyph } from "@satd/layout";

import { getGlyphQuad } from "@satd/fonts";
import { ELayoutKind, EPrintKind, layoutTextDraw } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { takesRoom, toDrawnRectangles, trimGlyph, unite } from "./letters.helper.ts";



const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * Make a glyph as the game draws it, over a rectangle 64 pixels wide, which is two for each texel of its cell
 *
 * @param cell - The cell of the sheet it is cut from
 * @returns The glyph
 */
function glyph(cell: number): IPlacedGlyph {
  return { rectangle: { left: 100, top: 20, right: 164, bottom: 60 }, cell, texture: getGlyphQuad(cell), color: 0xFFFFFFFF };
}

describe("the letters of a text", () => {
  describe("unite", () => {
    it("should be the smallest rectangle around all of them, whichever way each is turned", () => {
      expect(unite([{ left: 10, top: 40, right: 30, bottom: 20 }, { left: 50, top: 25, right: 25, bottom: 70 }])).toEqual({ x: 10, y: 20, width: 40, height: 50 });
    });

    it("should be nothing around none", () => {
      expect(unite([])).toBeNull();
    });
  });

  describe("trimGlyph", () => {
    it("should be as wide as the glyph is in the table of its font", () => {
      const width = TEST_FONT_DATA.tables[1].widths[40] ?? 0;

      expect(trimGlyph(glyph(40), EFont.SUBTITLES, TEST_FONT_DATA)).toEqual({ left: 100, top: 20, right: 100 + width * 2, bottom: 60 });
      expect(trimGlyph(glyph(40), EFont.MENU, TEST_FONT_DATA).right).toBe(100 + (TEST_FONT_DATA.tables[0].widths[40] ?? 0) * 2);
    });

    it("should take the width kept past the others for the exclamation mark of font 3, which is drawn from the first cell", () => {
      expect(trimGlyph(glyph(0), EFont.PRICEDOWN, TEST_FONT_DATA).right).toBe(100 + TEST_FONT_DATA.tables[1].replacementSpace * 2);
    });

    it("should be the whole cell for a glyph wider than its cell, and for one the widths say nothing of", () => {
      const [first, second] = TEST_FONT_DATA.tables;
      const wide = { tables: [first, { ...second, widths: second.widths.map(() => 40) }] as const };

      expect(trimGlyph(glyph(40), EFont.SUBTITLES, wide).right).toBe(164);
      expect(trimGlyph(glyph(230), EFont.PRICEDOWN, TEST_FONT_DATA).right).toBe(164);
    });
  });

  describe("toDrawnRectangles", () => {
    it("should list the letters of a print, then its buttons", () => {
      const layout = layoutTextDraw(createTextDraw({ id: "a", name: "A", text: "ab~u~c", shadow: 0, position: { x: 10, y: 10 } }), TEST_FONT_DATA, SCREEN);
      const print = layout?.kind === ELayoutKind.TEXT ? layout.prints.find(candidate => candidate.kind === EPrintKind.LINE) : undefined;
      const rectangles = toDrawnRectangles(print!, EFont.SUBTITLES, TEST_FONT_DATA);

      expect(rectangles).toHaveLength(4);
      expect(rectangles[0]?.left).toBe(print?.glyphs[0]?.rectangle.left);
      expect(rectangles[0]?.right).toBeCloseTo(print?.glyphs[1]?.rectangle.left ?? 0, 3);
      expect(rectangles[3]).toEqual(print?.buttons[0]?.rectangle);
    });
  });

  describe("takesRoom", () => {
    it("should hold for a rectangle with a width and a height, whichever way it is turned", () => {
      expect(takesRoom({ left: 10, top: 20, right: 11, bottom: 21 })).toBe(true);
      expect(takesRoom({ left: 11, top: 21, right: 10, bottom: 20 })).toBe(true);
    });

    it("should not hold for one with no width or no height", () => {
      expect(takesRoom({ left: 10, top: 20, right: 10, bottom: 80 })).toBe(false);
      expect(takesRoom({ left: 10, top: 20, right: 80, bottom: 20 })).toBe(false);
    });
  });
});
