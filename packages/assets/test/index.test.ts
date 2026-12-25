import type {
  IAlphaMap,
  IChunk,
  IImage,
  IMipLevel,
  ITexture,
  ITextureDictionary,
  TAddressMode,
  TAssetErrorCode,
  TChunkType,
  TD3dFormat,
  TFilterMode,
  TFontDictionaryKind,
  TPixelFormat,
  TRasterFlag,
  TTextureFlag,
  TTextureFormat,
} from "../src/index.ts";

import { EFontSheet } from "@satd/fonts";
import { describe, expect, it } from "vitest";

import * as assets from "../src/index.ts";
import { buildDictionary, buildTexture } from "./builders/texture-dictionary.builder.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * A DXT3 block that is white throughout, whose pixels have alpha 0 to 15, in order
 */
const WHITE_BLOCK = [0x10, 0x32, 0x54, 0x76, 0x98, 0xBA, 0xDC, 0xFE, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];

/**
 * @description
 * A DXT3 block that is white throughout, whose pixels all have an alpha of 13 of 15
 */
const FAINT_BLOCK = [0xDD, 0xDD, 0xDD, 0xDD, 0xDD, 0xDD, 0xDD, 0xDD, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];

/**
 * @description
 * A small fonts.txd: the two sheets, 4 by 4 each, in the layout of the stock file
 */
const FONTS = buildDictionary([
  buildTexture({ name: "font2", levels: [WHITE_BLOCK] }),
  buildTexture({ name: "font1", levels: [FAINT_BLOCK] }),
]);

/**
 * @description
 * A small sprite library: a DXT1 texture without alpha, a DXT5 one and one that is not compressed
 */
const SPRITES = buildDictionary([
  buildTexture({ name: "white", rasterFormat: 0x0200, d3dFormat: 0x31545844, flags: 0x08, levels: [[0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]] }),
  buildTexture({ name: "Logo", d3dFormat: 0x35545844, levels: [[255, 0, 0x88, 0xC6, 0xFA, 0x88, 0xC6, 0xFA, 0x00, 0xF8, 0x00, 0xF8, 0x00, 0x00, 0x00, 0x00]] }),
  buildTexture({ name: "cloud", rasterFormat: 0x0500, d3dFormat: 21, width: 1, height: 2, depth: 32, flags: 0x01, levels: [[1, 2, 3, 4, 5, 6, 7, 8]] }),
]);

describe("the assets", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(assets).sort()).toEqual([
      "AssetError",
      "CHUNK_HEADER_SIZE",
      "CUBE_MAP_FACES",
      "EAddressMode",
      "EAssetErrorCode",
      "EChunkType",
      "ED3dFormat",
      "EFilterMode",
      "EFontDictionaryKind",
      "EPixelFormat",
      "ERasterFlag",
      "ETextureFlag",
      "ETextureFormat",
      "MAX_LIBRARY_VERSION",
      "MAX_TEXTURE_SIZE",
      "MIN_LIBRARY_VERSION",
      "PALETTE_4_SIZE",
      "PALETTE_8_SIZE",
      "PIXEL_FORMAT_MASK",
      "RASTER_FORMAT_MASK",
      "STOCK_FONT_SHEETS",
      "STOCK_FONT_SHEET_SIZE",
      "TEXTURE_HEADER_SIZE",
      "TEXTURE_NAME_SIZE",
      "TEXTURE_PLATFORM",
      "checkLevel",
      "decode1555",
      "decode4444",
      "decode555",
      "decode565",
      "decode888",
      "decode8888",
      "decodeDxt1",
      "decodeDxt3",
      "decodeDxt5",
      "decodeLuminance8",
      "decodePalette8",
      "decodeTexture",
      "fillLevel",
      "findChunk",
      "findTexture",
      "identifyFonts",
      "isAlphaTexture",
      "parseTextureDictionary",
      "readChunk",
      "toAlphaMap",
      "toLibraryVersion",
      "unpack1555",
      "unpack4444",
      "unpack555",
      "unpack565",
      "unpremultiply",
      "widenChannel",
    ]);
  });

  it("should export its types", () => {
    expectType<IAlphaMap>();
    expectType<IChunk>();
    expectType<IImage>();
    expectType<IMipLevel>();
    expectType<ITexture>();
    expectType<ITextureDictionary>();
    expectType<TAddressMode>();
    expectType<TAssetErrorCode>();
    expectType<TChunkType>();
    expectType<TD3dFormat>();
    expectType<TFilterMode>();
    expectType<TFontDictionaryKind>();
    expectType<TPixelFormat>();
    expectType<TRasterFlag>();
    expectType<TTextureFlag>();
    expectType<TTextureFormat>();
  });

  it("should take a fonts.txd from its bytes to the two alpha maps a renderer draws glyphs from", () => {
    const [error, dictionary] = assets.parseTextureDictionary(FONTS);

    expect(error).toBeNull();
    expect(assets.identifyFonts(dictionary ?? { textures: [] })).toBe(assets.EFontDictionaryKind.MODIFIED);

    const sheets = Object.values(EFontSheet).map(name => assets.findTexture(dictionary ?? { textures: [] }, name));
    const maps = sheets.map(sheet => (sheet === null ? null : assets.toAlphaMap(sheet)[1]));

    expect(maps).toEqual([
      { width: 4, height: 4, alpha: new Uint8Array(16).fill(221), pixels: null },
      { width: 4, height: 4, alpha: Uint8Array.from([0, 17, 34, 51, 68, 85, 102, 119, 136, 153, 170, 187, 204, 221, 238, 255]), pixels: null },
    ]);
  });

  it("should take a sprite library from its bytes to the pixels of each of its textures", () => {
    const [error, dictionary] = assets.parseTextureDictionary(SPRITES);
    const images = (dictionary?.textures ?? []).map(texture => assets.decodeTexture(texture)[1]);

    expect(error).toBeNull();
    expect(images.map(image => [image?.width, image?.height])).toEqual([[4, 4], [4, 4], [1, 2]]);
    expect(images[0]?.pixels).toEqual(new Uint8Array(64).fill(255));
    expect(images[1]?.pixels.subarray(0, 16)).toEqual(Uint8Array.from([255, 0, 0, 255, 255, 0, 0, 0, 255, 0, 0, 219, 255, 0, 0, 182]));
    expect(images[2]?.pixels).toEqual(Uint8Array.from([3, 2, 1, 4, 7, 6, 5, 8]));
  });

  it("should tell which textures of a sprite library the game takes to have alpha", () => {
    const [, dictionary] = assets.parseTextureDictionary(SPRITES);

    expect((dictionary?.textures ?? []).map(texture => assets.isAlphaTexture(texture))).toEqual([false, true, true]);
  });

  it("should change nothing of the bytes it is given", () => {
    const fonts = FONTS.slice();
    const sprites = SPRITES.slice();

    for (const bytes of [fonts, sprites]) {
      const [, dictionary] = assets.parseTextureDictionary(bytes);

      for (const texture of dictionary?.textures ?? []) {
        assets.decodeTexture(texture);
        assets.toAlphaMap(texture);
      }
    }

    expect(fonts).toEqual(FONTS);
    expect(sprites).toEqual(SPRITES);
  });
});
