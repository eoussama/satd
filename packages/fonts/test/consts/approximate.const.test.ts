import { describe, expect, it } from "vitest";

import { APPROXIMATE_FONT_DATA, APPROXIMATE_WIDTH } from "../../src/consts/approximate.const.ts";
import { FONT_SOURCES } from "../../src/consts/font-source.const.ts";
import { CELL_WIDTH } from "../../src/consts/sheet.const.ts";
import { STOCK_FONT_FINGERPRINTS } from "../../src/consts/stock.const.ts";
import { getFontFingerprint, isStockFontData } from "../../src/helpers/fingerprint.helper.ts";
import { getGlyph, getGlyphWidth } from "../../src/helpers/glyph.helper.ts";



describe("the approximate font data", () => {
  it("should give everything half the width of a cell", () => {
    expect(APPROXIMATE_WIDTH).toBe(CELL_WIDTH / 2);
  });

  it("should have two tables of 208 widths, every one of them that width", () => {
    expect(APPROXIMATE_FONT_DATA.tables).toHaveLength(2);

    for (const table of APPROXIMATE_FONT_DATA.tables) {
      expect(table.widths).toHaveLength(208);
      expect(new Set(table.widths)).toEqual(new Set([APPROXIMATE_WIDTH]));
    }
  });

  it("should give the unproportional width and the replacement space value that width too", () => {
    for (const table of APPROXIMATE_FONT_DATA.tables) {
      expect(table.unproportional).toBe(APPROXIMATE_WIDTH);
      expect(table.replacementSpace).toBe(APPROXIMATE_WIDTH);
    }
  });

  it("should not be taken for the stock font data", () => {
    expect(isStockFontData(APPROXIMATE_FONT_DATA)).toBe(false);
  });

  it("should not even add up to what the stock tables do", () => {
    for (const table of APPROXIMATE_FONT_DATA.tables) {
      const { sum } = getFontFingerprint(table);

      expect(sum).toBe(208 * APPROXIMATE_WIDTH);
      expect(STOCK_FONT_FINGERPRINTS.map(stock => stock.sum)).not.toContain(sum);
    }
  });

  it("should move the pen by that width for every byte the game has a width for, in every font", () => {
    for (const source of Object.values(FONT_SOURCES)) {
      for (let byte = 32; byte < 240; byte++) {
        expect(getGlyphWidth(APPROXIMATE_FONT_DATA, source, getGlyph(source, byte), true)).toBe(APPROXIMATE_WIDTH);
        expect(getGlyphWidth(APPROXIMATE_FONT_DATA, source, getGlyph(source, byte), false)).toBe(APPROXIMATE_WIDTH);
      }
    }
  });
});
