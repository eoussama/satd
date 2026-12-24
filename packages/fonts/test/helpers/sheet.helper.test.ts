import { describe, expect, it } from "vitest";

import { getCellHeight, getGlyphQuad, toTexels } from "../../src/helpers/sheet.helper.ts";



describe("getCellHeight", () => {
  it("should return 40 for the slots of the twelve whole rows", () => {
    expect(getCellHeight(0)).toBe(40);
    expect(getCellHeight(33)).toBe(40);
    expect(getCellHeight(191)).toBe(40);
  });

  it("should return 32 for the slots of the short last row", () => {
    expect(getCellHeight(192)).toBe(32);
    expect(getCellHeight(207)).toBe(32);
  });

  it("should return 32 for the slots past the sheet, which the game draws as low", () => {
    expect(getCellHeight(208)).toBe(32);
    expect(getCellHeight(255)).toBe(32);
  });
});

describe("getGlyphQuad", () => {
  it("should start a glyph at the left edge of its column", () => {
    expect(getGlyphQuad(0).left).toBe(0);
    expect(getGlyphQuad(1).left).toBe(1 / 16);
    expect(getGlyphQuad(33).left).toBe(1 / 16);
    expect(getGlyphQuad(47).left).toBe(15 / 16);
  });

  it("should end a glyph a thousandth short of the right edge of its column", () => {
    expect(getGlyphQuad(0).right).toBeCloseTo(0.0615, 7);
    expect(getGlyphQuad(33).right).toBeCloseTo(1 / 16 + 0.0615, 7);
    expect(getGlyphQuad(47).right).toBeCloseTo(15 / 16 + 0.0615, 7);
  });

  it("should leave a margin out at the top and at the bottom of a whole cell", () => {
    const quad = getGlyphQuad(33);

    expect(quad.top).toBeCloseTo(2 / 12.8 + 0.0021, 7);
    expect(quad.bottomLeft).toBeCloseTo(2 / 12.8 + 0.076025, 7);
    expect(quad.bottomRight).toBe(quad.bottomLeft);
  });

  it("should sample a short glyph down to the bottom edge of the sheet, a little lower at its right corner", () => {
    const quad = getGlyphQuad(192);

    expect(quad.top).toBeCloseTo(12 / 12.8 + 0.0021, 7);
    expect(quad.bottomLeft).toBeCloseTo(12 / 12.8 + 0.062125, 7);
    expect(quad.bottomRight).toBeCloseTo(12 / 12.8 + 0.063125, 7);
  });

  it("should treat the last slot of a whole row and the first of the short row differently", () => {
    const whole = getGlyphQuad(191);
    const short = getGlyphQuad(192);

    expect(whole.bottomLeft - whole.top).toBeCloseTo(0.073925, 7);
    expect(short.bottomLeft - short.top).toBeCloseTo(0.060025, 7);
  });

  it("should place a slot past the sheet below its bottom edge, in the column its number gives", () => {
    const quad = getGlyphQuad(224);

    expect(quad.left).toBe(0);
    expect(quad.top).toBeGreaterThan(1);
    expect(quad.top).toBeCloseTo(14 / 12.8 + 0.0021, 7);
    expect(quad.bottomLeft).toBeCloseTo(14 / 12.8 + 0.062125, 7);
    expect(quad.bottomRight).toBeCloseTo(14 / 12.8 + 0.063125, 7);
  });

  it("should give numbers a 32-bit float holds, as the game's are", () => {
    for (let slot = 0; slot < 256; slot++) {
      for (const value of Object.values(getGlyphQuad(slot))) {
        expect(Math.fround(value)).toBe(value);
      }
    }
  });

  it("should round where the game does, which is not where the plain formula would", () => {
    const cellEnd = Math.fround(Math.fround(2 / 12.8) + 0.078125);

    expect(getGlyphQuad(33).bottomLeft).toBe(Math.fround(cellEnd - Math.fround(0.0021)));
    expect(getGlyphQuad(33).bottomLeft).not.toBe(2 / 12.8 + 0.076025);
  });
});

describe("toTexels", () => {
  it("should give the texels the letter A of the upper rows is sampled from, on a stock sheet", () => {
    const texels = toTexels(getGlyphQuad(33));

    expect(texels.left).toBe(32);
    expect(texels.right).toBeCloseTo(63.488, 4);
    expect(texels.top).toBeCloseTo(81.0752, 4);
    expect(texels.bottomLeft).toBeCloseTo(118.9248, 4);
    expect(texels.bottomRight).toBeCloseTo(118.9248, 4);
  });

  it("should give the texels a glyph of the short row is sampled from, on a stock sheet", () => {
    const texels = toTexels(getGlyphQuad(207));

    expect(texels.left).toBe(480);
    expect(texels.right).toBeCloseTo(511.488, 4);
    expect(texels.top).toBeCloseTo(481.0752, 4);
    expect(texels.bottomLeft).toBeCloseTo(511.808, 4);
    expect(texels.bottomRight).toBeCloseTo(512.32, 4);
  });

  it("should sample 31.488 by 37.8496 texels of a whole cell", () => {
    const texels = toTexels(getGlyphQuad(100));

    expect(texels.right - texels.left).toBeCloseTo(31.488, 4);
    expect(texels.bottomLeft - texels.top).toBeCloseTo(37.8496, 4);
  });

  it("should scale to a sheet of another size, across by its width and down by its height", () => {
    const quad = getGlyphQuad(33);
    const texels = toTexels(quad, 1024, 2048);

    expect(texels.left).toBe(quad.left * 1024);
    expect(texels.right).toBe(quad.right * 1024);
    expect(texels.top).toBe(quad.top * 2048);
    expect(texels.bottomLeft).toBe(quad.bottomLeft * 2048);
    expect(texels.bottomRight).toBe(quad.bottomRight * 2048);
  });
});
