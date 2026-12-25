import type { ISurface } from "../../src/types/surface.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import { ERasterErrorCode } from "../../src/enums/raster-error-code.enum.ts";
import { RasterError } from "../../src/errors/raster.error.ts";
import { checkSurface, compositeSurface, createSurface, toPlainPixels } from "../../src/helpers/surface.helper.ts";



/**
 * @description
 * Make a surface from its pixels
 *
 * @param width - How many pixels wide it is
 * @param height - How many pixels tall it is
 * @param pixels - Its pixels, 4 numbers each
 * @returns The surface
 */
function surfaceOf(width: number, height: number, pixels: ReadonlyArray<number>): ISurface {
  return { width, height, pixels: Uint8Array.from(pixels) };
}

/**
 * @description
 * Lay a surface over another one, which has to work
 *
 * @param target - The surface to lay it over
 * @param source - The surface to enlarge
 * @param scale - How many times larger it is laid
 * @param left - The column its left edge goes to
 * @param top - The row its top edge goes to
 * @returns The pixels of the result, as plain numbers
 */
function composite(target: ISurface, source: ISurface, scale: number, left?: number, top?: number): Array<number> {
  const [error, surface] = compositeSurface(target, source, scale, left, top);

  invariant(isDefined(surface), `the surfaces are laid over each other: ${error?.message}`);

  return [...surface.pixels];
}

describe("createSurface", () => {
  it("should hold four bytes for each pixel, all of them zero", () => {
    const [error, surface] = createSurface(3, 2);

    expect(error).toBeNull();
    expect(surface).toEqual({ width: 3, height: 2, pixels: new Uint8Array(24) });
  });

  it("should take the smallest and the largest side a surface can have", () => {
    expect(createSurface(1, 1)[1]?.pixels).toHaveLength(4);
    expect(createSurface(16384, 1)[1]?.pixels).toHaveLength(65536);
    expect(createSurface(1, 16384)[1]?.pixels).toHaveLength(65536);
  });

  it("should give every pixel an opaque color as it is", () => {
    const [, surface] = createSurface(2, 1, 0x3A506BFF);

    expect([...surface?.pixels ?? []]).toEqual([58, 80, 107, 255, 58, 80, 107, 255]);
  });

  it("should multiply a color by its alpha", () => {
    // 255 * 128 / 255 = 128, 128 * 128 / 255 = 64.25, and 3 * 128 / 255 = 1.506
    const [, surface] = createSurface(1, 1, 0xFF800380);

    expect([...surface?.pixels ?? []]).toEqual([128, 64, 2, 128]);
  });

  it("should hold nothing for a color with no alpha", () => {
    const [, surface] = createSurface(1, 2, 0xFFFFFF00);

    expect([...surface?.pixels ?? []]).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it("should refuse a side that is not a whole number from 1 to 16384", () => {
    for (const side of [0, -1, 1.5, 16385, Number.NaN, Number.POSITIVE_INFINITY]) {
      for (const [error, surface] of [createSurface(side, 4), createSurface(4, side)]) {
        expect(error).toBeInstanceOf(RasterError);
        expect(error?.code).toBe(ERasterErrorCode.INVALID_SIZE);
        expect(surface).toBeNull();
      }
    }
  });

  it("should say which size it refuses", () => {
    expect(createSurface(0, 448)[0]?.message).toBe("A surface cannot be 0 by 448: each side is a whole number from 1 to 16384");
  });
});

describe("checkSurface", () => {
  it("should find nothing wrong with a surface that was created", () => {
    const [, surface] = createSurface(640, 448);

    invariant(isDefined(surface), "the surface is created");

    expect(checkSurface(surface)).toBeNull();
  });

  it("should find nothing wrong with a surface made elsewhere that holds four bytes for each pixel", () => {
    expect(checkSurface({ width: 2, height: 3, pixels: new Uint8Array(24).fill(255) })).toBeNull();
  });

  it("should refuse a surface whose size is not one a surface can have", () => {
    for (const [width, height] of [[0, 1], [1, 0], [2.5, 2], [2, 16385], [Number.NaN, 2]] as const) {
      const error = checkSurface({ width, height, pixels: new Uint8Array(16) });

      expect(error?.code).toBe(ERasterErrorCode.INVALID_SIZE);
    }
  });

  it("should refuse a surface that holds too few bytes, or too many", () => {
    const short = checkSurface({ width: 2, height: 2, pixels: new Uint8Array(15) });
    const long = checkSurface({ width: 2, height: 2, pixels: new Uint8Array(17) });

    expect(short?.code).toBe(ERasterErrorCode.INVALID_PIXELS);
    expect(short?.message).toBe("A surface of 2 by 2 takes 16 bytes, and 15 are there");
    expect(long?.code).toBe(ERasterErrorCode.INVALID_PIXELS);
  });
});

describe("compositeSurface", () => {
  /**
   * @description
   * A surface of 2 by 1: an opaque red pixel and an opaque green one
   */
  const PAIR = surfaceOf(2, 1, [255, 0, 0, 255, 0, 255, 0, 255]);

  it("should copy a surface over an empty one of the same size at a scale of 1", () => {
    const [, target] = createSurface(2, 1);

    invariant(isDefined(target), "the surface is created");

    expect(composite(target, PAIR, 1)).toEqual([...PAIR.pixels]);
  });

  it("should make a clean square of every pixel", () => {
    const [, target] = createSurface(4, 2);

    invariant(isDefined(target), "the surface is created");

    expect(composite(target, PAIR, 2)).toEqual([
      ...[255, 0, 0, 255],
      ...[255, 0, 0, 255],
      ...[0, 255, 0, 255],
      ...[0, 255, 0, 255],
      ...[255, 0, 0, 255],
      ...[255, 0, 0, 255],
      ...[0, 255, 0, 255],
      ...[0, 255, 0, 255],
    ]);
  });

  it("should lay the surface at the column and the row it is given, and leave the rest as it was", () => {
    const [, target] = createSurface(4, 3, 0x0000FFFF);
    const dot = surfaceOf(1, 1, [9, 8, 7, 255]);

    invariant(isDefined(target), "the surface is created");

    const pixels = composite(target, dot, 2, 1, 1);
    const blue = [0, 0, 255, 255];
    const gray = [9, 8, 7, 255];

    expect(pixels).toEqual([
      ...[...blue, ...blue, ...blue, ...blue],
      ...[...blue, ...gray, ...gray, ...blue],
      ...[...blue, ...gray, ...gray, ...blue],
    ]);
  });

  it("should cut off what falls off the larger surface, on every side", () => {
    const [, target] = createSurface(2, 2);
    const quarters = surfaceOf(2, 2, [1, 1, 1, 255, 2, 2, 2, 255, 3, 3, 3, 255, 4, 4, 4, 255]);

    invariant(isDefined(target), "the surface is created");

    // At a scale of 3 from (-2, -2), the surface runs from -2 to 4: the 2 by 2 in view starts in its first pixel.
    expect(composite(target, quarters, 3, -2, -2)).toEqual([1, 1, 1, 255, 2, 2, 2, 255, 3, 3, 3, 255, 4, 4, 4, 255]);

    // From (1, 1) only its first pixel reaches the last pixel of the larger surface.
    expect(composite(target, quarters, 3, 1, 1)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 255]);

    // Wholly off the larger surface, nothing of it is laid.
    expect(composite(target, quarters, 3, 2, 0)).toEqual(Array.from<number>({ length: 16 }).fill(0));
    expect(composite(target, quarters, 3, 0, -6)).toEqual(Array.from<number>({ length: 16 }).fill(0));
  });

  it("should let what lies behind show through where the surface hides only a part of it", () => {
    const target = surfaceOf(1, 1, [200, 100, 255, 255]);
    const source = surfaceOf(1, 1, [100, 50, 0, 128]);

    // 100 + 200 * 127 / 255 = 199.6, 50 + 100 * 127 / 255 = 99.8, 0 + 255 * 127 / 255 = 127, and 128 + 127 = 255
    expect(composite(target, source, 1)).toEqual([200, 100, 127, 255]);
  });

  it("should leave what lies behind as it is under a pixel that hides nothing, and replace it under one that hides all", () => {
    const target = surfaceOf(2, 1, [10, 20, 30, 40, 10, 20, 30, 40]);
    const source = surfaceOf(2, 1, [0, 0, 0, 0, 5, 6, 7, 255]);

    expect(composite(target, source, 1)).toEqual([10, 20, 30, 40, 5, 6, 7, 255]);
  });

  it("should add up how much two half hidden layers hide", () => {
    const target = surfaceOf(1, 1, [0, 0, 64, 128]);
    const source = surfaceOf(1, 1, [64, 0, 0, 128]);

    // 64 + 0, 0, 0 + 64 * 127 / 255 = 31.9, and 128 + 128 * 127 / 255 = 191.7
    expect(composite(target, source, 1)).toEqual([64, 0, 32, 192]);
  });

  it("should stop a channel at 255 when a surface made elsewhere holds more color than alpha", () => {
    const target = surfaceOf(1, 1, [10, 20, 30, 255]);
    const source = surfaceOf(1, 1, [255, 250, 0, 0]);

    expect(composite(target, source, 1)).toEqual([255, 255, 30, 255]);
  });

  it("should change neither surface", () => {
    const target = surfaceOf(2, 1, [1, 2, 3, 4, 5, 6, 7, 8]);
    const source = surfaceOf(1, 1, [9, 9, 9, 255]);
    const [, result] = compositeSurface(target, source, 2);

    expect([...target.pixels]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...source.pixels]).toEqual([9, 9, 9, 255]);
    expect(result?.pixels).not.toBe(target.pixels);
    expect(result).toEqual({ width: 2, height: 1, pixels: Uint8Array.from([9, 9, 9, 255, 9, 9, 9, 255]) });
  });

  it("should refuse a scale that is not a whole number from 1 up", () => {
    for (const scale of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const [error, surface] = compositeSurface(PAIR, PAIR, scale);

      expect(error?.code).toBe(ERasterErrorCode.INVALID_SCALE);
      expect(surface).toBeNull();
    }

    expect(compositeSurface(PAIR, PAIR, 0)[0]?.message).toBe("A surface cannot be laid 0 times larger: the scale is a whole number from 1 up");
  });

  it("should refuse a column or a row that is not a whole number", () => {
    for (const place of [0.5, Number.NaN, Number.NEGATIVE_INFINITY]) {
      expect(compositeSurface(PAIR, PAIR, 1, place, 0)[0]?.code).toBe(ERasterErrorCode.INVALID_PLACE);
      expect(compositeSurface(PAIR, PAIR, 1, 0, place)[0]?.code).toBe(ERasterErrorCode.INVALID_PLACE);
    }

    expect(compositeSurface(PAIR, PAIR, 1, 0.5, 2)[0]?.message).toBe("A surface cannot be laid at 0.5, 2: the column and the row are whole numbers");
  });

  it("should refuse a surface that is not one, whichever of the two it is", () => {
    const broken = { width: 2, height: 1, pixels: new Uint8Array(7) };
    const sizeless = { width: 0, height: 1, pixels: new Uint8Array(0) };

    expect(compositeSurface(broken, PAIR, 1)[0]?.code).toBe(ERasterErrorCode.INVALID_PIXELS);
    expect(compositeSurface(PAIR, broken, 1)[0]?.code).toBe(ERasterErrorCode.INVALID_PIXELS);
    expect(compositeSurface(sizeless, PAIR, 1)[0]?.code).toBe(ERasterErrorCode.INVALID_SIZE);
    expect(compositeSurface(PAIR, sizeless, 1)[0]?.code).toBe(ERasterErrorCode.INVALID_SIZE);
  });
});

describe("toPlainPixels", () => {
  it("should leave an opaque pixel as it is", () => {
    expect(toPlainPixels(surfaceOf(1, 1, [58, 80, 107, 255]))).toEqual([null, Uint8Array.from([58, 80, 107, 255])]);
  });

  it("should divide a color by its alpha", () => {
    // 64 * 255 / 128 = 127.5, 32 * 255 / 128 = 63.75, and 128 * 255 / 128 = 255
    expect(toPlainPixels(surfaceOf(1, 1, [64, 32, 128, 128]))[1]).toEqual(Uint8Array.from([128, 64, 255, 128]));
  });

  it("should give four zeros for a pixel that hides nothing, whatever color it holds", () => {
    expect(toPlainPixels(surfaceOf(2, 1, [0, 0, 0, 0, 9, 9, 9, 0]))[1]).toEqual(new Uint8Array(8));
  });

  it("should stop a channel at 255 when a surface made elsewhere holds more color than alpha", () => {
    expect(toPlainPixels(surfaceOf(1, 1, [200, 100, 0, 100]))[1]).toEqual(Uint8Array.from([255, 255, 0, 100]));
  });

  it("should give back the plain color a surface was created from", () => {
    const [, surface] = createSurface(1, 1, 0xFF8040C0);

    invariant(isDefined(surface), "the surface is created");

    // Multiplied by an alpha of 192 the color is kept as 192, 96 and 48, which divide back to 255, 127.5 and 63.75.
    expect([...surface.pixels]).toEqual([192, 96, 48, 192]);
    expect(toPlainPixels(surface)[1]).toEqual(Uint8Array.from([255, 128, 64, 192]));
  });

  it("should not change the surface", () => {
    const surface = surfaceOf(1, 1, [64, 32, 128, 128]);
    const [, pixels] = toPlainPixels(surface);

    expect([...surface.pixels]).toEqual([64, 32, 128, 128]);
    expect(pixels).not.toBe(surface.pixels);
  });

  it("should refuse a surface that is not one", () => {
    const [error, pixels] = toPlainPixels({ width: 1, height: 1, pixels: new Uint8Array(3) });

    expect(error?.code).toBe(ERasterErrorCode.INVALID_PIXELS);
    expect(pixels).toBeNull();
  });
});
