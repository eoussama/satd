import { invariant, isDefined } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import { ERasterErrorCode } from "../../src/enums/raster-error-code.enum.ts";
import { RasterError } from "../../src/errors/raster.error.ts";
import { checkSurface, createSurface } from "../../src/helpers/surface.helper.ts";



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
