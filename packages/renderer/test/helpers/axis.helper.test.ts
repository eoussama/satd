import { ETextureAddress, getNearestTexel, getPixelSpan, getTexelPosition } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { findNearestTexel, getSpanEnd, getSpanStart, toCoarse, writeAxis, writePlace, writeSlant } from "../../src/helpers/axis.helper.ts";



/**
 * @description
 * Work out where a pixel of a quad reads a texture from the four numbers of an axis, the way the shader does,
 * rounding every step to a float of 32 bits as a graphics card does
 *
 * @param axis - The four numbers of the axis, as the buffer holds them
 * @param count - How many pixels the pixel lies from the first one of the quad
 * @returns The place among the texels
 */
function locate(axis: Float32Array, count: number): number {
  const [whole = 0, rest = 0, coarse = 0, fine = 0] = axis;
  const turns = Math.fround(coarse * count);
  const left = Math.fround(Math.fround(Math.fround(turns - Math.floor(turns)) + rest) + Math.fround(fine * count));

  return whole + Math.floor(turns) + left;
}

/**
 * @description
 * Find where a pixel reads a texture the way the software paint does: as far along the part of the texture
 * as the center of the pixel lies along the rectangle
 *
 * @param pixel - The column or the row of the pixel
 * @param from - Where the edge of the rectangle is that the texture starts at
 * @param to - Where the edge across from it is
 * @param textureFrom - The texture coordinate at the first edge
 * @param textureTo - The texture coordinate at the second edge
 * @returns The texture coordinate the pixel reads
 */
function toCoordinate(pixel: number, from: number, to: number, textureFrom: number, textureTo: number): number {
  return textureFrom + (pixel - from) / (to - from) * (textureTo - textureFrom);
}

describe("getSpanStart and getSpanEnd", () => {
  it("should give the pixels whose centers lie inside, the center on the first edge and not the one on the second", () => {
    expect([getSpanStart(2, 5, 10), getSpanEnd(2, 5, 10)]).toEqual([2, 5]);
    expect([getSpanStart(2.3, 5.3, 10), getSpanEnd(2.3, 5.3, 10)]).toEqual([3, 6]);
    expect([getSpanStart(300.3, 330.3, 640), getSpanEnd(300.3, 330.3, 640)]).toEqual([301, 331]);
  });

  it("should take the edges in either order", () => {
    expect([getSpanStart(5.3, 2.3, 10), getSpanEnd(5.3, 2.3, 10)]).toEqual([3, 6]);
  });

  it("should cover nothing between two edges that hold no center", () => {
    expect(getSpanStart(2.1, 2.9, 10)).toBe(getSpanEnd(2.1, 2.9, 10));
    expect(getSpanStart(4, 4, 10)).toBe(getSpanEnd(4, 4, 10));
  });

  it("should cut a rectangle off at the edges of the screen", () => {
    expect([getSpanStart(-5.5, 3, 10), getSpanEnd(-5.5, 3, 10)]).toEqual([0, 3]);
    expect([getSpanStart(7.5, 300, 10), getSpanEnd(7.5, 300, 10)]).toEqual([8, 10]);
    expect([getSpanStart(-9, -2, 10), getSpanEnd(-9, -2, 10)]).toEqual([0, 0]);
    expect([getSpanStart(12, 20, 10), getSpanEnd(12, 20, 10)]).toEqual([10, 10]);
  });

  it("should cover nothing for an edge that is not a finite number", () => {
    for (const [from, to] of [[Number.NaN, 5], [2, Number.NaN], [Number.NEGATIVE_INFINITY, 5], [2, Number.POSITIVE_INFINITY]] as const) {
      expect([getSpanStart(from, to, 10), getSpanEnd(from, to, 10)]).toEqual([0, 0]);
    }
  });

  it("should give what the software paint gives, for edges of every kind", () => {
    const edges = [-3, -0.5, 0, 0.25, 0.5, 1, 2.999, 3, 3.001, 7.5, 9.99, 10, 10.01, 250, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

    for (const from of edges) {
      for (const to of edges) {
        expect({ start: getSpanStart(from, to, 10), end: getSpanEnd(from, to, 10) }).toEqual(getPixelSpan(from, to, 10));
      }
    }
  });
});

describe("toCoarse", () => {
  it("should keep a step that has few bits as it is", () => {
    for (const step of [0, 1, -1, 0.5, 0.75, 31.5, -1023, 1 / 1024]) {
      expect(toCoarse(step)).toBe(step);
    }
  });

  it("should stay within a thousandth of the step", () => {
    for (const step of [0.683_333_333, 31.488 / 46.08, 37.8496 / 27, -0.123_456_789, 1 / 3, 512 / 300.3, 1e-6, 123_456.789]) {
      expect(Math.abs(step - toCoarse(step))).toBeLessThanOrEqual(Math.abs(step) / 1024);
    }
  });

  it("should give a number whose products with a count of pixels a float of 32 bits holds exactly", () => {
    for (const step of [0.683_333_333, 31.488 / 46.08, 37.8496 / 27, -0.123_456_789, 1 / 3, 512 / 300.3, 1e-6, 123_456.789]) {
      const coarse = toCoarse(step);

      expect(Math.fround(coarse)).toBe(coarse);

      for (const count of [1, 2, 3, 45, 1000, 1919, 4095, 16_383]) {
        expect(Math.fround(coarse * count)).toBe(coarse * count);
      }
    }
  });
});

describe("writePlace", () => {
  it("should write a place as a whole number and what is left of it, and a step as a coarse part and a fine part", () => {
    const floats = new Float32Array(6).fill(9);

    writePlace(floats, 1, 81.5752, 0.683_333_333);

    expect(floats[0]).toBe(9);
    expect(floats[1]).toBe(81);
    expect(floats[2]).toBe(Math.fround(81.5752 - 81));
    expect(floats[3]).toBe(toCoarse(0.683_333_333));
    expect(floats[4]).toBe(Math.fround(0.683_333_333 - toCoarse(0.683_333_333)));
    expect(floats[5]).toBe(9);
  });

  it("should count what is left of a place below zero from the whole number below it", () => {
    const floats = new Float32Array(4);

    writePlace(floats, 0, -0.25, -0.5);

    expect([...floats]).toEqual([-1, 0.75, -0.5, 0]);
  });

  it("should keep what is left of a place below 1 as a float of 32 bits, so that its whole part stays the one it has", () => {
    const floats = new Float32Array(4);

    // A hair below zero: a float of 32 bits would round what is left of it up to 1, which is the next whole number.
    writePlace(floats, 0, -3e-14, 0);

    expect(floats[0]).toBe(-1);
    expect(floats[1]).toBeLessThan(1);
    expect(floats[1]).toBe(1 - 2 ** -24);
  });
});

describe("writeAxis", () => {
  it("should write the place of the first pixel as a whole texel and what is left, and its step in two parts", () => {
    const floats = new Float32Array(6).fill(9);

    // A texture of 4 texels over 8 pixels: half a texel a pixel, and the first pixel reads a quarter of a texel before the first center.
    writeAxis(floats, 1, 0, 8, 0, 8, 0, 1, 4);

    expect([...floats]).toEqual([9, -1, 0.5, 0.5, 0, 9]);
  });

  it("should take no step for a quad of one pixel, however close the edges of its rectangle lie", () => {
    const floats = new Float32Array(4);

    writeAxis(floats, 0, 5, 1, 4.999_999_9, 5.000_000_1, 0, 1, 512);

    expect(floats[2]).toBe(0);
    expect(floats[3]).toBe(0);
    expect(Number.isFinite(floats[0])).toBe(true);
    expect((floats[0] ?? 0) + (floats[1] ?? 0)).toBeCloseTo(getTexelPosition(toCoordinate(5, 4.999_999_9, 5.000_000_1, 0, 1), 512), 3);
  });

  it("should give the first pixel the place the software paint reads, to the last bit a float holds", () => {
    const floats = new Float32Array(4);

    // The letter A of font 1 at 1920 by 1080, from "Example: one glyph at 1920 by 1080" in docs/rendering/text.md.
    writeAxis(floats, 0, 100, 46, 99.52, 145.6, 1 / 16, 1 / 16 + 0.0615, 512);

    const place = getTexelPosition(toCoordinate(100, 99.52, 145.6, 1 / 16, 1 / 16 + 0.0615), 512);

    expect(floats[0]).toBe(Math.floor(place));
    expect(floats[1]).toBe(Math.fround(place - Math.floor(place)));
  });

  it("should let the shader find where every pixel reads, within a millionth of a texel", () => {
    const cases = [
      // A glyph stretched across, a glyph squeezed down, a sprite of 512 over a whole screen, a picture of 8 texels blown up.
      { first: 100, count: 46, from: 99.52, to: 145.6, textureFrom: 1 / 16, textureTo: 1 / 16 + 0.0615, size: 512 },
      { first: 245, count: 27, from: 244.08, to: 271.08, textureFrom: 2 / 12.8 + 0.0021, textureTo: 2 / 12.8 + 0.076_025, size: 512 },
      { first: 0, count: 1920, from: -0.3, to: 1920.4, textureFrom: 1 / 1024, textureTo: 1 + 1 / 1024, size: 512 },
      { first: 7, count: 1000, from: 6.75, to: 1100.2, textureFrom: 1 / 1024, textureTo: 1 + 1 / 1024, size: 8 },
      // A texture of 1024 squeezed into a few pixels, and a rectangle that is turned around.
      { first: 3, count: 5, from: 2.5, to: 7.6, textureFrom: 1 / 1024, textureTo: 1 + 1 / 1024, size: 1024 },
      { first: 11, count: 300, from: 310.7, to: 10.2, textureFrom: 1 / 1024, textureTo: 1 + 1 / 1024, size: 256 },
      // A screen as wide as one can be, read from a texture as wide as one can be.
      { first: 0, count: 16_384, from: -0.5, to: 16_384.25, textureFrom: 0, textureTo: 1, size: 16_384 },
    ];

    for (const { first, count, from, to, textureFrom, textureTo, size } of cases) {
      const floats = new Float32Array(4);

      writeAxis(floats, 0, first, count, from, to, textureFrom, textureTo, size);

      for (let pixel = first; pixel < first + count; pixel += Math.max(1, Math.floor(count / 97))) {
        const place = getTexelPosition(toCoordinate(pixel, from, to, textureFrom, textureTo), size);

        expect(Math.abs(locate(floats, pixel - first) - place)).toBeLessThan(1e-6);
      }

      const last = getTexelPosition(toCoordinate(first + count - 1, from, to, textureFrom, textureTo), size);

      expect(Math.abs(locate(floats, count - 1) - last)).toBeLessThan(1e-6);
    }
  });
});

describe("findNearestTexel", () => {
  it("should find the texel the center of a pixel falls in", () => {
    // A picture of 16 texels over 40 pixels, a third of a pixel off.
    for (let pixel = 3; pixel < 43; pixel++) {
      expect(findNearestTexel(pixel, 2.3, 42.3, 1 / 1024, 1 + 1 / 1024, 16, ETextureAddress.CLAMP)).toBe(getNearestTexel(toCoordinate(pixel, 2.3, 42.3, 1 / 1024, 1 + 1 / 1024), 16));
    }
  });

  it("should read a texel for a whole run of pixels where the picture is magnified, and skip texels where it is squeezed", () => {
    const magnified = Array.from({ length: 8 }, (_, pixel) => findNearestTexel(pixel, -0.5, 7.5, 0, 1, 2, ETextureAddress.CLAMP));
    const squeezed = Array.from({ length: 2 }, (_, pixel) => findNearestTexel(pixel, -0.5, 1.5, 0, 1, 8, ETextureAddress.CLAMP));

    expect(magnified).toEqual([0, 0, 0, 0, 1, 1, 1, 1]);
    expect(squeezed).toEqual([2, 6]);
  });

  it("should take the steps of the software paint where the edge of a texel falls on the center of a pixel", () => {
    // A picture of 3 texels over 9 pixels, placed so that every third pixel has its center on the edge of a texel.
    // The texel that is read there hangs on how the last bit of each step is rounded: it is either of the two.
    const from = 5 + 9 / 1024;
    const texels = Array.from({ length: 8 }, (_, index) => findNearestTexel(6 + index, from, from + 9, 1 / 1024, 1 + 1 / 1024, 3, ETextureAddress.CLAMP));

    expect(texels).toEqual(Array.from({ length: 8 }, (_, index) => getNearestTexel(toCoordinate(6 + index, from, from + 9, 1 / 1024, 1 + 1 / 1024), 3)));
    expect(texels.filter((_, index) => index % 3 !== 2)).toEqual([0, 0, 1, 1, 2, 2]);
    expect([0, 1]).toContain(texels[2]);
    expect([1, 2]).toContain(texels[5]);
  });

  it("should follow a rectangle that is turned around", () => {
    expect(Array.from({ length: 4 }, (_, pixel) => findNearestTexel(pixel, 3.5, -0.5, 0, 1, 4, ETextureAddress.CLAMP))).toEqual([3, 2, 1, 0]);
  });

  it("should hold the read at the edge of the texture, or go around to its other side", () => {
    // The last pixel reads 1/1024 of the picture past its edge: the texel after the last.
    expect(findNearestTexel(1023, -0.5, 1023.5, 1 / 1024, 1 + 1 / 1024, 1024, ETextureAddress.CLAMP)).toBe(1023);
    expect(findNearestTexel(1023, -0.5, 1023.5, 1 / 1024, 1 + 1 / 1024, 1024, ETextureAddress.WRAP)).toBe(0);
  });
});

describe("writeSlant", () => {
  it("should write how much further across than down the first pixel lies, how that changes by a column and by a row, and the slant", () => {
    const floats = new Float32Array(6).fill(9);

    // The first pixel is a quarter of the way across and half of the way down.
    writeSlant(floats, 1, 1, 3, 2, 2, { left: 0, top: 0, right: 4, bottom: 4 }, 0.512);

    expect([...floats]).toEqual([9, -0.25, 0.25, 0.25, Math.fround(0.512), 9]);
  });

  it("should count from the edges of the rectangle, not from the pixels it covers", () => {
    const floats = new Float32Array(4);

    writeSlant(floats, 0, 10, 46, 20, 22, { left: 9.52, top: 19.25, right: 55.6, bottom: 40.85 }, 0.512);

    const width = 55.6 - 9.52;
    const height = 40.85 - 19.25;

    expect(floats[0]).toBe(Math.fround((10 - 9.52) / width - (20 - 19.25) / height));
    expect(floats[1]).toBe(Math.fround(1 / width));
    expect(floats[2]).toBe(Math.fround(1 / height));
  });

  it("should follow a rectangle that is turned around", () => {
    const floats = new Float32Array(4);

    writeSlant(floats, 0, 0, 4, 0, 4, { left: 4, top: 4, right: 0, bottom: 0 }, 1);

    // The first pixel lies all the way across and all the way down, and each column and each row goes back a quarter.
    expect([...floats]).toEqual([0, -0.25, -0.25, 1]);
  });

  it("should take no step along an axis the quad covers one pixel of", () => {
    const floats = new Float32Array(4);

    writeSlant(floats, 0, 5, 1, 7, 1, { left: 4.999_999, top: 6.999_999, right: 5.000_001, bottom: 7.000_001 }, 0.512);

    expect(floats[1]).toBe(0);
    expect(floats[2]).toBe(0);
  });
});
