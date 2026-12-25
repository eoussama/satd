import type {
  IPicture,
  IPixelSpan,
  ISheet,
  ISpritePicture,
  ISurface,
  ITextures,
  TRasterErrorCode,
  TTextureAddress,
} from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as raster from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the raster", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(raster).sort()).toEqual([
      "BYTES_PER_PIXEL",
      "CHANNEL_MAX",
      "EMPTY_TEXTURES",
      "ERasterErrorCode",
      "ETextureAddress",
      "MAX_SURFACE_SIZE",
      "PIXEL_CENTER",
      "RasterError",
      "TEXEL_CENTER",
      "addressTexel",
      "blendChannel",
      "checkSurface",
      "createSurface",
      "filterTexels",
      "getPixelSpan",
      "getTexelPosition",
      "roundChannel",
      "tintChannel",
      "toSpriteKey",
    ]);
  });

  it("should export its types", () => {
    expectType<IPicture>();
    expectType<IPixelSpan>();
    expectType<ISheet>();
    expectType<ISpritePicture>();
    expectType<ISurface>();
    expectType<ITextures>();
    expectType<TRasterErrorCode>();
    expectType<TTextureAddress>();
  });
});
