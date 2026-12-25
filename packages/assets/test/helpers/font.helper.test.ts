import type { ITexture } from "../../src/types/texture.type.ts";

import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { EFontDictionaryKind } from "../../src/enums/font-dictionary-kind.enum.ts";
import { ETextureFormat } from "../../src/enums/texture-format.enum.ts";
import { identifyFonts, toAlphaMap } from "../../src/helpers/font.helper.ts";
import { parseTextureDictionary } from "../../src/helpers/texture-dictionary.helper.ts";
import { buildDictionary, buildTexture } from "../builders/texture-dictionary.builder.ts";



/**
 * @description
 * A DXT3 block as the stock sheets are made of: white throughout, with the glyph in the alpha alone.
 * Its pixels have alpha 0 to 15, in order.
 */
const WHITE_BLOCK = [0x10, 0x32, 0x54, 0x76, 0x98, 0xBA, 0xDC, 0xFE, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];

/**
 * @description
 * The alpha of each pixel of the white block
 */
const WHITE_BLOCK_ALPHA = [0, 17, 34, 51, 68, 85, 102, 119, 136, 153, 170, 187, 204, 221, 238, 255];

/**
 * @description
 * Create a sheet as the stock file has them: 512 by 512, DXT3, one level.
 * Its level is as long as a stock one and holds nothing, since what a dictionary is told as goes by headers alone.
 *
 * @param name - The name of the sheet
 * @param init - Whatever differs from a stock sheet
 * @returns The sheet
 */
function makeSheet(name: string, init: Partial<ITexture> = {}): ITexture {
  return {
    name,
    maskName: "",
    filterMode: 1,
    addressU: 1,
    addressV: 1,
    rasterFormat: 0x0300,
    d3dFormat: 0x33545844,
    width: 512,
    height: 512,
    depth: 16,
    hasAlpha: true,
    isCompressed: true,
    format: ETextureFormat.DXT3,
    palette: null,
    levels: [{ width: 512, height: 512, data: new Uint8Array(262144) }],
    ...init,
  };
}

/**
 * @description
 * Create a small texture of one level, to turn into an alpha map
 *
 * @param format - The layout the texture is in
 * @param width - How many pixels wide the texture is
 * @param height - How many pixels tall the texture is
 * @param data - The bytes of its level
 * @returns The texture
 */
function makeSmall(format: ITexture["format"], width: number, height: number, data: ReadonlyArray<number>): ITexture {
  return makeSheet("font1", { format, width, height, levels: [{ width, height, data: Uint8Array.from(data) }] });
}

describe("toAlphaMap", () => {
  it("should keep the alpha of a white sheet, one byte for each pixel, and no color", () => {
    expect(toAlphaMap(makeSmall(ETextureFormat.DXT3, 4, 4, WHITE_BLOCK))).toEqual([null, {
      width: 4,
      height: 4,
      alpha: Uint8Array.from(WHITE_BLOCK_ALPHA),
      pixels: null,
    }]);
  });

  it("should keep the alpha exactly as the sheet has it, faint as it may be", () => {
    // A sheet whose strongest alpha is 13 of 15, as one of the stock sheets is.
    const data = [0xD1, 0x0D, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, ...WHITE_BLOCK.slice(8)];
    const [error, map] = toAlphaMap(makeSmall(ETextureFormat.DXT3, 4, 1, data));

    expect(error).toBeNull();
    expect(map?.alpha).toEqual(Uint8Array.from([17, 221, 221, 0]));
  });

  it("should take a sheet of any size", () => {
    const [error, map] = toAlphaMap(makeSmall(ETextureFormat.DXT3, 6, 3, [...WHITE_BLOCK, ...WHITE_BLOCK]));

    expect(error).toBeNull();
    expect(map?.width).toBe(6);
    expect(map?.height).toBe(3);
    expect(map?.alpha).toEqual(Uint8Array.from([0, 17, 34, 51, 0, 17, 68, 85, 102, 119, 68, 85, 136, 153, 170, 187, 136, 153]));
    expect(map?.pixels).toBeNull();
  });

  it("should take a sheet in any layout", () => {
    const [error, map] = toAlphaMap(makeSmall(ETextureFormat.RGBA_8888, 2, 1, [255, 255, 255, 10, 255, 255, 255, 200]));

    expect(error).toBeNull();
    expect(map).toEqual({ width: 2, height: 1, alpha: Uint8Array.from([10, 200]), pixels: null });
  });

  it("should keep the color too when a pixel is not white", () => {
    const [error, map] = toAlphaMap(makeSmall(ETextureFormat.RGBA_8888, 2, 1, [255, 255, 255, 10, 255, 254, 255, 200]));

    expect(error).toBeNull();
    expect(map?.alpha).toEqual(Uint8Array.from([10, 200]));
    expect(map?.pixels).toEqual(Uint8Array.from([255, 255, 255, 10, 255, 254, 255, 200]));
  });

  it("should keep the color when the only pixel that is not white is an invisible one", () => {
    const [error, map] = toAlphaMap(makeSmall(ETextureFormat.RGBA_8888, 2, 1, [0, 0, 0, 0, 255, 255, 255, 255]));

    expect(error).toBeNull();
    expect(map?.alpha).toEqual(Uint8Array.from([0, 255]));
    expect(map?.pixels).toEqual(Uint8Array.from([0, 0, 0, 0, 255, 255, 255, 255]));
  });

  it("should keep the color when the first pixels are white and the last one is not", () => {
    const [, map] = toAlphaMap(makeSmall(ETextureFormat.RGBA_8888, 3, 1, [255, 255, 255, 1, 255, 255, 255, 2, 254, 255, 255, 3]));

    expect(map?.pixels).toEqual(Uint8Array.from([255, 255, 255, 1, 255, 255, 255, 2, 255, 255, 254, 3]));
  });

  it("should use the level at full size, whatever others the sheet has", () => {
    const small = { width: 2, height: 2, data: Uint8Array.from(WHITE_BLOCK) };
    const sheet = makeSheet("font2", { width: 4, height: 4, levels: [{ width: 4, height: 4, data: Uint8Array.from(WHITE_BLOCK) }, small] });

    expect(toAlphaMap(sheet)[1]?.alpha).toHaveLength(16);
  });

  it("should return the error of a sheet that cannot be decoded", () => {
    const [error, map] = toAlphaMap(makeSmall(ETextureFormat.DXT3, 0, 4, WHITE_BLOCK));

    expect(error?.code).toBe(EAssetErrorCode.INVALID_SIZE);
    expect(map).toBeNull();
    expect(toAlphaMap(makeSmall(null, 4, 4, WHITE_BLOCK))[0]?.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
  });

  it("should make the map of a sheet whose file holds less than its layout takes, with no alpha where nothing was read", () => {
    const [, short] = toAlphaMap(makeSmall(ETextureFormat.DXT3, 8, 4, WHITE_BLOCK));
    const [, blank] = toAlphaMap(makeSheet("font1", { format: ETextureFormat.DXT3, width: 8, height: 4, levels: [] }));
    const [, whole] = toAlphaMap(makeSmall(ETextureFormat.DXT3, 4, 4, WHITE_BLOCK));

    expect(short?.alpha).toHaveLength(32);
    expect(Array.from({ length: 4 }, (_, row) => [...(short?.alpha.subarray(row * 8, row * 8 + 4) ?? [])]).flat()).toEqual([...(whole?.alpha ?? [])]);
    expect(Array.from({ length: 4 }, (_, row) => [...(short?.alpha.subarray(row * 8 + 4, row * 8 + 8) ?? [])]).flat()).toEqual(Array.from<number>({ length: 16 }).fill(0));
    expect(blank?.alpha).toEqual(new Uint8Array(32));
  });
});

describe("identifyFonts", () => {
  it("should tell a dictionary with the two sheets of the stock file, in its order, as stock", () => {
    expect(identifyFonts({ textures: [makeSheet("font2"), makeSheet("font1")] })).toBe(EFontDictionaryKind.STOCK);
  });

  it("should tell a file built like the stock one as stock once it is read", () => {
    const level = new Uint8Array(262144);
    const sheets = ["font2", "font1"].map(name => buildTexture({ name, width: 512, height: 512, levels: [level] }));
    const [error, dictionary] = parseTextureDictionary(buildDictionary(sheets));

    expect(error).toBeNull();
    expect(identifyFonts(dictionary ?? { textures: [] })).toBe(EFontDictionaryKind.STOCK);
  });

  it("should tell a dictionary that lacks a sheet as not a fonts.txd", () => {
    expect(identifyFonts({ textures: [] })).toBe(EFontDictionaryKind.NOT_FONTS);
    expect(identifyFonts({ textures: [makeSheet("font1")] })).toBe(EFontDictionaryKind.NOT_FONTS);
    expect(identifyFonts({ textures: [makeSheet("font2")] })).toBe(EFontDictionaryKind.NOT_FONTS);
    expect(identifyFonts({ textures: [makeSheet("font2"), makeSheet("font3")] })).toBe(EFontDictionaryKind.NOT_FONTS);
    expect(identifyFonts({ textures: [makeSheet("radar_zero"), makeSheet("fist")] })).toBe(EFontDictionaryKind.NOT_FONTS);
  });

  it("should tell a dictionary that has the two sheets in the other order as modified", () => {
    expect(identifyFonts({ textures: [makeSheet("font1"), makeSheet("font2")] })).toBe(EFontDictionaryKind.MODIFIED);
  });

  it("should tell a dictionary whose sheets are named in another case as modified, since the game finds them all the same", () => {
    expect(identifyFonts({ textures: [makeSheet("FONT2"), makeSheet("font1")] })).toBe(EFontDictionaryKind.MODIFIED);
    expect(identifyFonts({ textures: [makeSheet("font2"), makeSheet("Font1")] })).toBe(EFontDictionaryKind.MODIFIED);
  });

  it("should tell a dictionary that has another texture beside the two sheets as modified", () => {
    expect(identifyFonts({ textures: [makeSheet("font2"), makeSheet("font1"), makeSheet("font3")] })).toBe(EFontDictionaryKind.MODIFIED);
    expect(identifyFonts({ textures: [makeSheet("font2"), makeSheet("font1"), makeSheet("font1")] })).toBe(EFontDictionaryKind.MODIFIED);
  });

  it("should tell a dictionary whose sheets differ from the stock ones in anything their header says as modified", () => {
    const changes: ReadonlyArray<Partial<ITexture>> = [
      { maskName: "font1m" },
      { filterMode: 2 },
      { addressU: 3 },
      { addressV: 3 },
      { rasterFormat: 0x8300 },
      { d3dFormat: 0x35545844 },
      { width: 1024 },
      { height: 1024 },
      { depth: 32 },
      { hasAlpha: false },
      { format: ETextureFormat.DXT5 },
      { levels: [] },
      { levels: [{ width: 512, height: 512, data: new Uint8Array(262144) }, { width: 256, height: 256, data: new Uint8Array(65536) }] },
      { levels: [{ width: 512, height: 512, data: new Uint8Array(262145) }] },
    ];

    for (const change of changes) {
      expect(identifyFonts({ textures: [makeSheet("font2", change), makeSheet("font1")] }), JSON.stringify(Object.keys(change))).toBe(EFontDictionaryKind.MODIFIED);
      expect(identifyFonts({ textures: [makeSheet("font2"), makeSheet("font1", change)] }), JSON.stringify(Object.keys(change))).toBe(EFontDictionaryKind.MODIFIED);
    }
  });
});
