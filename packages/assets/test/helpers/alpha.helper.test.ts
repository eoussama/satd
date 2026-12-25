import type { ITexture } from "../../src/types/texture.type.ts";

import { describe, expect, it } from "vitest";

import { EPixelFormat } from "../../src/enums/pixel-format.enum.ts";
import { ERasterFlag } from "../../src/enums/raster-flag.enum.ts";
import { isAlphaTexture } from "../../src/helpers/alpha.helper.ts";



/**
 * @description
 * Create a texture as far as the flag goes: whether it is compressed, its raster format, and the flag of its header
 *
 * @param isCompressed - Whether the header flags the texture as compressed
 * @param rasterFormat - The raster format of the texture
 * @param hasAlpha - Whether the header flags the texture as having alpha
 * @returns The texture
 */
function make(isCompressed: boolean, rasterFormat: number, hasAlpha: boolean): ITexture {
  return {
    name: "sprite",
    maskName: "",
    filterMode: 1,
    addressU: 1,
    addressV: 1,
    rasterFormat,
    d3dFormat: 0,
    width: 4,
    height: 4,
    depth: 16,
    hasAlpha,
    isCompressed,
    format: null,
    palette: null,
    levels: [],
  };
}

describe("isAlphaTexture", () => {
  it("should go by the flag of the header for a compressed texture", () => {
    expect(isAlphaTexture(make(true, EPixelFormat.RGB_565, true))).toBe(true);
    expect(isAlphaTexture(make(true, EPixelFormat.RGB_565, false))).toBe(false);
  });

  it("should not go by the pixel format of a compressed texture", () => {
    expect(isAlphaTexture(make(true, EPixelFormat.RGBA_4444, false))).toBe(false);
    expect(isAlphaTexture(make(true, EPixelFormat.RGBA_1555, false))).toBe(false);
    expect(isAlphaTexture(make(true, EPixelFormat.RGB_888, true))).toBe(true);
  });

  it("should take a texture of 1555, 4444 or 8888 that is not compressed to have alpha, whatever its header says", () => {
    for (const format of [EPixelFormat.RGBA_1555, EPixelFormat.RGBA_4444, EPixelFormat.RGBA_8888]) {
      expect(isAlphaTexture(make(false, format, false))).toBe(true);
      expect(isAlphaTexture(make(false, format, true))).toBe(true);
    }
  });

  it("should take a texture of any other pixel format that is not compressed to have none, whatever its header says", () => {
    for (const format of [EPixelFormat.RGB_565, EPixelFormat.LUMINANCE_8, EPixelFormat.RGB_888, EPixelFormat.RGB_555, 0x0000, 0x0700, 0x0F00]) {
      expect(isAlphaTexture(make(false, format, true))).toBe(false);
      expect(isAlphaTexture(make(false, format, false))).toBe(false);
    }
  });

  it("should look at the pixel format alone, not at the flags above it", () => {
    const flags = ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP;

    expect(isAlphaTexture(make(false, EPixelFormat.RGBA_8888 | flags, false))).toBe(true);
    expect(isAlphaTexture(make(false, EPixelFormat.RGB_888 | flags, true))).toBe(false);
  });

  it("should go by the pixel format of the colors of a palette", () => {
    expect(isAlphaTexture(make(false, EPixelFormat.RGBA_8888 | ERasterFlag.PALETTE_8, false))).toBe(true);
    expect(isAlphaTexture(make(false, EPixelFormat.RGB_888 | ERasterFlag.PALETTE_8, true))).toBe(false);
  });
});
