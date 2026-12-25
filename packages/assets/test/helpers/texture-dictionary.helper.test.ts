import type { ITextureDictionary } from "../../src/types/texture-dictionary.type.ts";
import type { ITextureInit } from "../builders/texture-dictionary.builder.ts";

import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { ED3dFormat } from "../../src/enums/d3d-format.enum.ts";
import { EPixelFormat } from "../../src/enums/pixel-format.enum.ts";
import { ERasterFlag } from "../../src/enums/raster-flag.enum.ts";
import { ETextureFlag } from "../../src/enums/texture-flag.enum.ts";
import { ETextureFormat } from "../../src/enums/texture-format.enum.ts";
import { AssetError } from "../../src/errors/asset.error.ts";
import { findTexture, parseTextureDictionary } from "../../src/helpers/texture-dictionary.helper.ts";
import { buildChunk, join, toBytes } from "../builders/chunk.builder.ts";
import { buildDictionary, buildTexture, buildTextureStruct } from "../builders/texture-dictionary.builder.ts";



/**
 * @description
 * A DXT1 texture of 4 by 4 without alpha, as most sprites of the game are
 */
const DXT1: ITextureInit = {
  name: "white",
  rasterFormat: EPixelFormat.RGB_565,
  d3dFormat: ED3dFormat.DXT1,
  flags: ETextureFlag.COMPRESSED,
  levels: [[0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]],
};

/**
 * @description
 * A DXT3 texture of 4 by 4 with alpha, as the font sheets of the game are
 */
const DXT3: ITextureInit = {
  name: "font1",
  levels: [[0x10, 0x32, 0x54, 0x76, 0x98, 0xBA, 0xDC, 0xFE, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]],
};

/**
 * @description
 * A DXT5 texture of 8 by 4 with two levels, as a texture made by a player can be
 */
const DXT5: ITextureInit = {
  name: "Logo",
  maskName: "LogoA",
  sampling: 0x3206,
  rasterFormat: EPixelFormat.RGBA_4444 | ERasterFlag.MIPMAP,
  d3dFormat: ED3dFormat.DXT5,
  width: 8,
  height: 4,
  levels: [
    join(new Uint8Array(16).fill(0x11), new Uint8Array(16).fill(0x22)),
    new Uint8Array(16).fill(0x33),
  ],
};

/**
 * @description
 * A texture of 2 by 2 that is not compressed and has alpha, as the particles of the game are
 */
const PLAIN: ITextureInit = {
  name: "cloud",
  rasterFormat: EPixelFormat.RGBA_8888,
  d3dFormat: ED3dFormat.A8R8G8B8,
  width: 2,
  height: 2,
  depth: 32,
  flags: ETextureFlag.ALPHA,
  levels: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]],
};

/**
 * @description
 * Read a dictionary that a test expects to be read
 *
 * @param bytes - The bytes of the file
 * @returns The dictionary
 */
function parse(bytes: Uint8Array): ITextureDictionary {
  const [error, dictionary] = parseTextureDictionary(bytes);

  expect(error).toBeNull();

  return dictionary ?? { textures: [] };
}

/**
 * @description
 * Read a file that holds one texture, and give the layout its levels are in
 *
 * @param init - Whatever differs from a font sheet of the game
 * @returns The layout, or null if the header names none the game reads
 */
function formatOf(init: ITextureInit): unknown {
  return parse(buildDictionary([buildTexture(init)])).textures[0]?.format;
}

/**
 * @description
 * Read a file that a test expects to be refused
 *
 * @param bytes - The bytes of the file
 * @returns The error
 */
function refuse(bytes: Uint8Array): AssetError {
  const [error, dictionary] = parseTextureDictionary(bytes);

  expect(error).toBeInstanceOf(AssetError);
  expect(dictionary).toBeNull();

  return error ?? new AssetError(EAssetErrorCode.TRUNCATED, "");
}

describe("parseTextureDictionary", () => {
  it("should read a dictionary of one texture of each kind", () => {
    const { textures } = parse(buildDictionary([DXT1, DXT3, DXT5, PLAIN].map(buildTexture)));

    expect(textures.map(texture => texture.name)).toEqual(["white", "font1", "Logo", "cloud"]);
    expect(textures.map(texture => texture.format)).toEqual([ETextureFormat.DXT1, ETextureFormat.DXT3, ETextureFormat.DXT5, ETextureFormat.RGBA_8888]);
  });

  it("should read everything the header of a texture says", () => {
    const { textures } = parse(buildDictionary([buildTexture(DXT5)]));

    expect(textures).toEqual([{
      name: "Logo",
      maskName: "LogoA",
      filterMode: 6,
      addressU: 2,
      addressV: 3,
      rasterFormat: 0x8300,
      d3dFormat: 0x35545844,
      width: 8,
      height: 4,
      depth: 16,
      hasAlpha: true,
      isCompressed: true,
      format: "dxt5",
      palette: null,
      levels: [
        { width: 8, height: 4, data: Uint8Array.from(DXT5.levels?.[0] ?? []) },
        { width: 4, height: 2, data: Uint8Array.from(DXT5.levels?.[1] ?? []) },
      ],
    }]);
  });

  it("should read the flags of a texture that is neither compressed nor has alpha", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: EPixelFormat.RGB_888, d3dFormat: ED3dFormat.X8R8G8B8, flags: 0 })])).textures;

    expect(texture?.hasAlpha).toBe(false);
    expect(texture?.isCompressed).toBe(false);
    expect(texture?.depth).toBe(32);
    expect(texture?.format).toBe(ETextureFormat.RGB_888);
  });

  it("should keep the levels as the file stores them, as views on the bytes it is given", () => {
    const bytes = buildDictionary([buildTexture(PLAIN)]);
    const [texture] = parse(bytes).textures;
    const data = texture?.levels[0]?.data;

    expect(data).toEqual(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]));
    expect(data?.buffer).toBe(bytes.buffer);
  });

  it("should read an empty dictionary", () => {
    expect(parseTextureDictionary(buildDictionary([]))).toEqual([null, { textures: [] }]);
  });

  it("should read bytes that are a view on a longer buffer", () => {
    const bytes = join([9, 9, 9, 9, 9], buildDictionary([buildTexture(PLAIN)])).subarray(5);
    const [texture] = parse(bytes).textures;

    expect(texture?.name).toBe("cloud");
    expect(texture?.levels[0]?.data).toEqual(Uint8Array.from(PLAIN.levels?.[0] ?? []));
  });

  it("should ignore what follows the dictionary in the file", () => {
    const bytes = join(buildDictionary([buildTexture(DXT1)]), new Uint8Array(100), [1, 2, 3]);

    expect(parse(bytes).textures).toHaveLength(1);
  });

  it("should read a dictionary whose device id is not the one the game's files have", () => {
    const bytes = buildChunk(0x16, join(buildChunk(0x01, [1, 0, 0, 0]), buildTexture(DXT1)));

    expect(parse(bytes).textures).toHaveLength(1);
  });

  it("should read as many textures as the dictionary says it holds, and no more", () => {
    const bytes = buildDictionary([DXT1, DXT3, PLAIN].map(buildTexture), 2);

    expect(parse(bytes).textures.map(texture => texture.name)).toEqual(["white", "font1"]);
  });

  it("should skip the chunks the format does not ask for, wherever they are", () => {
    const unknown = buildChunk(0x0253F2F9, [1, 2, 3, 4, 5]);
    const texture = buildChunk(0x15, join(unknown, buildChunk(0x03, [6, 7]), buildChunk(0x01, buildTextureStruct(PLAIN)), buildChunk(0x03, [8])));
    const bytes = buildChunk(0x16, join(unknown, buildChunk(0x01, [...toBytes(2, 2), ...toBytes(2, 2)]), unknown, texture, buildChunk(0x03, [9]), unknown, buildTexture(DXT1)));

    expect(parse(bytes).textures.map(item => item.name)).toEqual(["cloud", "white"]);
  });

  it("should read a dictionary and a texture that have no extension", () => {
    const texture = buildChunk(0x15, buildChunk(0x01, buildTextureStruct(PLAIN)));
    const bytes = buildChunk(0x16, join(buildChunk(0x01, [1, 0, 2, 0]), texture));

    expect(parse(bytes).textures.map(item => item.name)).toEqual(["cloud"]);
  });

  it("should ignore what follows the levels in the struct of the last texture, after which the game looks for nothing", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...PLAIN, tail: [1, 2, 3, 4, 5, 6, 7] })])).textures;

    expect(texture?.levels).toHaveLength(1);
    expect(parse(buildDictionary([buildTexture(DXT1), buildTexture({ ...PLAIN, tail: [1, 2, 3, 4, 5, 6, 7] })])).textures).toHaveLength(2);
  });

  it("should look for a texture from where the reading of the one before it stopped, as the game does, and so refuse a file whose struct holds more than the game reads", () => {
    const error = refuse(buildDictionary([buildTexture({ ...PLAIN, tail: [1, 2, 3, 4, 5, 6, 7] }), buildTexture(DXT1)]));

    expect(error.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(error.offset).toBe(52 + 88 + 4 + 16);
    expect(error.message).toBe("Texture 0 (\"cloud\") holds 7 bytes behind the levels the game reads of it. The game takes them for chunks as it looks for the next texture, and comes to none it can read, at byte 160");
  });

  it("should refuse a file for the level of a texture whose header counts none, unless that texture is the last", () => {
    const uncounted = buildTexture({ ...PLAIN, levelCount: 0 });
    const error = refuse(buildDictionary([buildTexture(DXT1), uncounted, buildTexture(DXT3)]));
    const { textures } = parse(buildDictionary([buildTexture(DXT1), buildTexture(DXT3), uncounted]));

    expect(error.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(error.message).toMatch(/^Texture 1 \("cloud"\) holds 20 bytes behind the levels the game reads of it\. /);
    expect(textures.map(texture => texture.levels.length)).toEqual([1, 1, 0]);
  });

  it("should tell of the bytes the game does not read when it takes them for a texture it cannot read", () => {
    const error = refuse(buildDictionary([buildTexture({ ...PLAIN, tail: buildChunk(0x15) }), buildTexture(DXT1)]));

    expect(error.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(error.message).toMatch(/^Texture 0 \("cloud"\) holds 12 bytes behind the levels the game reads of it\. /);
  });

  it("should read on when the bytes the game does not read are chunks it steps over", () => {
    const { textures } = parse(buildDictionary([buildTexture({ ...PLAIN, tail: join(buildChunk(0x00), buildChunk(0x7F, [1, 2, 3])) }), buildTexture(DXT1)]));

    expect(textures.map(texture => texture.name)).toEqual(["cloud", "white"]);
  });

  it("should end a name at its first zero byte, whatever follows it", () => {
    const name = [0x61, 0x62, 0x00, 0x63, 0x64];
    const maskName = [0x00, 0x6A, 0x75, 0x6E, 0x6B];
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, name, maskName })])).textures;

    expect(texture?.name).toBe("ab");
    expect(texture?.maskName).toBe("");
  });

  it("should keep 31 characters of a name that fills its field without a zero byte, as the game does", () => {
    const name = Array.from({ length: 32 }, (_, index) => 0x41 + (index % 26));
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, name, maskName: name })])).textures;

    expect(texture?.name).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZABCDE");
    expect(texture?.maskName).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZABCDE");
  });

  it("should take each byte of a name for one character, also above 127", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, name: [0x63, 0x61, 0x66, 0xE9] })])).textures;

    expect(texture?.name).toBe("caf\u00E9");
  });

  it("should read a filter mode and address modes that RenderWare has no name for", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, sampling: 0x0000 })])).textures;

    expect(texture?.filterMode).toBe(0);
    expect(texture?.addressU).toBe(0);
    expect(texture?.addressV).toBe(0);
  });

  it("should read the filter mode from the low byte, and each address mode from the 4 bits that follow", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, sampling: 0xFFFFA5C3 })])).textures;

    expect(texture?.filterMode).toBe(0xC3);
    expect(texture?.addressU).toBe(0x5);
    expect(texture?.addressV).toBe(0xA);
  });

  it("should read a texture whose header gives a depth that does not go with its format", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, depth: 4 })])).textures;

    expect(texture?.depth).toBe(4);
    expect(texture?.format).toBe(ETextureFormat.DXT1);
  });

  it("should halve each level down to 1, and never go below it", () => {
    const levels = Array.from({ length: 6 }, () => [0]);
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, width: 8, height: 2, levels })])).textures;

    expect(texture?.levels.map(level => [level.width, level.height])).toEqual([[8, 2], [4, 1], [2, 1], [1, 1], [1, 1], [1, 1]]);
  });

  it("should halve an odd side downwards", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, width: 5, height: 3, levels: [[0], [0], [0]] })])).textures;

    expect(texture?.levels.map(level => [level.width, level.height])).toEqual([[5, 3], [2, 1], [1, 1]]);
  });

  it("should read each level right after the one before it", () => {
    const levels = [Array.from({ length: 64 }, (_, index) => index), Array.from({ length: 16 }, (_, index) => 100 + index), [200, 201, 202, 203]];
    const [texture] = parse(buildDictionary([buildTexture({ ...PLAIN, width: 4, height: 4, levels })])).textures;

    expect(texture?.levels.map(level => Array.from(level.data))).toEqual(levels);
  });

  it("should read a level that is empty, as the smallest levels of a compressed texture can be", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, levels: [DXT1.levels?.[0] ?? [], [], []] })])).textures;

    expect(texture?.levels.map(level => level.data.length)).toEqual([8, 0, 0]);
  });

  it("should read as many levels as the header says, even none when the struct holds one", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...PLAIN, levelCount: 0 })])).textures;

    expect(texture?.levels).toEqual([]);
  });

  it("should read the first level alone when the header says the graphics card makes the others", () => {
    const rasterFormat = EPixelFormat.RGBA_8888 | ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP;
    const [texture] = parse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat, levelCount: 3, flags: ETextureFlag.ALPHA | ETextureFlag.AUTO_MIPMAP })])).textures;

    expect(texture?.levels).toHaveLength(1);
  });

  it("should refuse a texture flagged as one whose levels the graphics card makes when its raster format lacks one of the two flags the game asks for", () => {
    for (const flag of [0, ERasterFlag.MIPMAP, ERasterFlag.AUTO_MIPMAP]) {
      const plain = refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: EPixelFormat.RGBA_8888 | flag, flags: ETextureFlag.ALPHA | ETextureFlag.AUTO_MIPMAP })]));
      const compressed = refuse(buildDictionary([buildTexture({ ...DXT1, rasterFormat: EPixelFormat.RGB_565 | flag, flags: ETextureFlag.COMPRESSED | ETextureFlag.AUTO_MIPMAP })]));

      expect(plain.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
      expect(plain.offset).toBe(52 + 72);
      expect(plain.message).toBe(`Texture 0 ("cloud") is flagged as a texture whose levels the graphics card makes, and the game has no card make the levels of one with the raster format 0x${(EPixelFormat.RGBA_8888 | flag).toString(16).toUpperCase()}, at byte 124`);
      expect(compressed.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    }
  });

  it("should refuse a paletted texture flagged as one whose levels the graphics card makes, which the game never has a card do", () => {
    const rasterFormat = EPixelFormat.RGBA_8888 | ERasterFlag.PALETTE_8 | ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP;
    const init = { ...PLAIN, rasterFormat, d3dFormat: ED3dFormat.P8, depth: 8, palette: new Uint8Array(1024), levels: [[0, 1, 2, 3]] };

    expect(parse(buildDictionary([buildTexture(init)])).textures).toHaveLength(1);
    expect(refuse(buildDictionary([buildTexture({ ...init, flags: ETextureFlag.ALPHA | ETextureFlag.AUTO_MIPMAP })])).message).toContain("is flagged as a texture whose levels the graphics card makes");
  });

  it("should read the 256 colors of an 8-bit palette, which come before the levels", () => {
    const palette = Array.from({ length: 1024 }, (_, index) => index % 251);
    const init = { ...PLAIN, rasterFormat: EPixelFormat.RGBA_8888 | ERasterFlag.PALETTE_8, d3dFormat: ED3dFormat.P8, depth: 8, palette, levels: [[0, 1, 2, 3]] };
    const [texture] = parse(buildDictionary([buildTexture(init)])).textures;

    expect(texture?.format).toBe(ETextureFormat.PALETTE_8);
    expect(texture?.palette).toEqual(Uint8Array.from(palette));
    expect(texture?.levels[0]?.data).toEqual(Uint8Array.from([0, 1, 2, 3]));
  });

  it("should name the layout of a compressed texture after its Direct3D format, whatever its pixel format", () => {
    const formats = [
      [ED3dFormat.DXT1, ETextureFormat.DXT1],
      [ED3dFormat.DXT2, ETextureFormat.DXT2],
      [ED3dFormat.DXT3, ETextureFormat.DXT3],
      [ED3dFormat.DXT4, ETextureFormat.DXT4],
      [ED3dFormat.DXT5, ETextureFormat.DXT5],
    ] as const;

    for (const [d3dFormat, format] of formats) {
      for (const rasterFormat of Object.values(EPixelFormat)) {
        expect(formatOf({ ...DXT1, rasterFormat, d3dFormat })).toBe(format);
      }
    }
  });

  it("should name the layout of a texture that is not compressed after its pixel format", () => {
    const formats = [
      [EPixelFormat.RGBA_1555, ED3dFormat.A1R5G5B5, ETextureFormat.RGBA_1555],
      [EPixelFormat.RGB_565, ED3dFormat.R5G6B5, ETextureFormat.RGB_565],
      [EPixelFormat.RGBA_4444, ED3dFormat.A4R4G4B4, ETextureFormat.RGBA_4444],
      [EPixelFormat.LUMINANCE_8, ED3dFormat.L8, ETextureFormat.LUMINANCE_8],
      [EPixelFormat.RGBA_8888, ED3dFormat.A8R8G8B8, ETextureFormat.RGBA_8888],
      [EPixelFormat.RGB_888, ED3dFormat.X8R8G8B8, ETextureFormat.RGB_888],
      [EPixelFormat.RGB_555, ED3dFormat.X1R5G5B5, ETextureFormat.RGB_555],
    ] as const;

    for (const [rasterFormat, d3dFormat, format] of formats) {
      expect(formatOf({ ...PLAIN, rasterFormat, d3dFormat })).toBe(format);
      expect(formatOf({ ...PLAIN, rasterFormat: rasterFormat | ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP, d3dFormat })).toBe(format);
    }
  });

  it("should name no layout for a compressed texture whose Direct3D format is not a compressed one, which only a graphics card can tell of", () => {
    expect(formatOf({ ...DXT1, d3dFormat: ED3dFormat.R5G6B5 })).toBeNull();
    expect(formatOf({ ...DXT1, d3dFormat: 0x36545844 })).toBeNull();
    expect(formatOf({ ...DXT1, d3dFormat: 0 })).toBeNull();
  });

  it("should name the paletted layout whether the colors of the palette are 888 or 8888", () => {
    const palette = new Uint8Array(1024);

    for (const pixelFormat of [EPixelFormat.RGB_888, EPixelFormat.RGBA_8888]) {
      expect(formatOf({ ...PLAIN, rasterFormat: pixelFormat | ERasterFlag.PALETTE_8, d3dFormat: ED3dFormat.P8, palette })).toBe(ETextureFormat.PALETTE_8);
    }
  });

  it("should read a cube map that is flagged as compressed, as the game does, and keep the levels of its first face", () => {
    const faces = Array.from({ length: 6 }, (_, face) => [new Uint8Array(16).fill(face + 1), new Uint8Array(8).fill(face + 11)]);
    const init = { ...DXT1, rasterFormat: EPixelFormat.RGB_565 | ERasterFlag.MIPMAP, width: 8, height: 4, flags: ETextureFlag.COMPRESSED | ETextureFlag.CUBE_MAP, levels: faces.flat(), levelCount: 2 };
    const { textures } = parse(buildDictionary([buildTexture(init), buildTexture(DXT3)]));

    expect(textures.map(texture => texture.name)).toEqual(["white", "font1"]);
    expect(textures[0]?.format).toBe(ETextureFormat.DXT1);
    expect(textures[0]?.levels).toEqual([
      { width: 8, height: 4, data: new Uint8Array(16).fill(1) },
      { width: 4, height: 2, data: new Uint8Array(8).fill(11) },
    ]);
  });

  it("should refuse a cube map whose file does not hold the levels of six faces", () => {
    const error = refuse(buildDictionary([buildTexture({ ...DXT1, flags: ETextureFlag.COMPRESSED | ETextureFlag.CUBE_MAP })]));

    expect(error.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error.message).toBe("The length of level 1 of texture 0 (\"white\") takes 4 bytes, and 0 are left, at byte 152");
  });

  it("should refuse a texture that is not compressed and whose Direct3D format is not that of its pixel format, as the game does", () => {
    const unflagged = refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: EPixelFormat.RGBA_4444, d3dFormat: ED3dFormat.DXT3, flags: ETextureFlag.ALPHA })]));

    expect(unflagged.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    expect(unflagged.offset).toBe(52 + 72);
    expect(unflagged.message).toBe("Texture 0 (\"cloud\") is not flagged as compressed, and its Direct3D format is 0x33545844 where its raster format, 0x300, goes with 0x1A, at byte 124");
    expect(refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: EPixelFormat.RGBA_8888, d3dFormat: ED3dFormat.X8R8G8B8 })])).code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    expect(refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: EPixelFormat.RGB_565, d3dFormat: 0 })])).code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
  });

  it("should refuse a paletted texture whose Direct3D format is not the paletted one", () => {
    const palette = new Uint8Array(1024);
    const error = refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: EPixelFormat.RGBA_8888 | ERasterFlag.PALETTE_8, d3dFormat: ED3dFormat.A8R8G8B8, palette })]));

    expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    expect(error.message).toBe("Texture 0 (\"cloud\") is not flagged as compressed, and its Direct3D format is 0x15 where its raster format, 0x2500, goes with 0x29, at byte 124");
  });

  it("should refuse a pixel format that is not one of the seven that hold colors, compressed or not", () => {
    for (const rasterFormat of [0x0700, 0x0800, 0x0900, 0x0B00, 0x0F00, ERasterFlag.PALETTE_8]) {
      for (const init of [DXT1, PLAIN]) {
        const error = refuse(buildDictionary([buildTexture({ ...init, rasterFormat, palette: new Uint8Array(1024) })]));

        expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
        expect(error.offset).toBe(52 + 72);
        expect(error.message).toBe(`Texture 0 ("${init.name}") has the raster format 0x${rasterFormat.toString(16).toUpperCase()}, which the game makes no texture of, at byte 124`);
      }
    }
  });

  it("should refuse a raster format that names no pixel format for a compressed texture and for a cube map", () => {
    for (const rasterFormat of [0x0000, ERasterFlag.MIPMAP, ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP]) {
      for (const flags of [ETextureFlag.COMPRESSED, ETextureFlag.CUBE_MAP, ETextureFlag.COMPRESSED | ETextureFlag.CUBE_MAP]) {
        const error = refuse(buildDictionary([buildTexture({ ...DXT1, rasterFormat, d3dFormat: 51, flags })]));

        expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
        expect(error.message).toContain("which the game makes no texture of");
      }
    }
  });

  it("should read a plain texture whose raster format names no pixel format, with no layout, as the game makes it from its Direct3D format alone", () => {
    for (const rasterFormat of [0x0000, ERasterFlag.MIPMAP, ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP]) {
      for (const d3dFormat of [20, 28, 51, 60, 81, 0x32495441]) {
        const { textures } = parse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat, d3dFormat, flags: 0 }), buildTexture(DXT1)]));

        expect(textures.map(texture => texture.name)).toEqual(["cloud", "white"]);
        expect(textures.map(texture => texture.format)).toEqual([null, ETextureFormat.DXT1]);
        expect(textures[0]?.levels).toHaveLength(1);
      }
    }
  });

  it("should refuse such a texture when RenderWare has a raster format for its Direct3D format, which the header then does not name", () => {
    for (const rasterFormat of [0x0000, ERasterFlag.MIPMAP]) {
      for (const d3dFormat of [0, 70, 71, 73, 75, 77, 79, 80, 82, 83, ...Object.values(ED3dFormat)]) {
        const error = refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat, d3dFormat })]));

        expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
        expect(error.offset).toBe(52 + 72);
        expect(error.message).toBe(`Texture 0 ("cloud") has the raster format 0x${rasterFormat.toString(16).toUpperCase()}, which names no pixel format, and the game makes no such texture of the Direct3D format 0x${d3dFormat.toString(16).toUpperCase()}, at byte 124`);
      }
    }
  });

  it("should ask the same of such a texture as of any other when it is flagged as one whose levels the graphics card makes", () => {
    const init = { ...PLAIN, d3dFormat: 51, flags: ETextureFlag.AUTO_MIPMAP, levelCount: 2 };

    expect(refuse(buildDictionary([buildTexture({ ...init, rasterFormat: 0 })])).message).toContain("is flagged as a texture whose levels the graphics card makes");
    expect(parse(buildDictionary([buildTexture({ ...init, rasterFormat: ERasterFlag.MIPMAP | ERasterFlag.AUTO_MIPMAP })])).textures[0]?.levels).toHaveLength(1);
  });

  it("should refuse a raster format with a bit outside the byte the game keeps of one, compressed or not", () => {
    for (const stray of [0x01, 0x80, 0x10000, 0x80000000]) {
      for (const init of [DXT1, PLAIN]) {
        const rasterFormat = (init.rasterFormat ?? 0) + stray;
        const error = refuse(buildDictionary([buildTexture({ ...init, rasterFormat })]));

        expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
        expect(error.offset).toBe(52 + 72);
        expect(error.message).toBe(`Texture 0 ("${init.name}") has the raster format 0x${rasterFormat.toString(16).toUpperCase()}, which the game makes no texture of, at byte 124`);
      }
    }
  });

  it("should refuse a texture with a 4-bit palette before it reads the palette, compressed or not, with an 8-bit flag beside it or not", () => {
    for (const flag of [ERasterFlag.PALETTE_4, ERasterFlag.PALETTE_4 | ERasterFlag.PALETTE_8]) {
      for (const init of [DXT1, PLAIN]) {
        const error = refuse(buildDictionary([buildTexture({ ...init, rasterFormat: EPixelFormat.RGBA_8888 | flag, d3dFormat: ED3dFormat.P8, depth: 4, levels: [] })]));

        expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
        expect(error.message).toContain("which the game makes no texture of");
      }
    }
  });

  it("should refuse a paletted texture whose colors are neither 888 nor 8888, compressed or not, as the game does", () => {
    const palette = new Uint8Array(1024);

    for (const pixelFormat of [EPixelFormat.RGBA_1555, EPixelFormat.RGB_565, EPixelFormat.RGBA_4444, EPixelFormat.LUMINANCE_8, EPixelFormat.RGB_555]) {
      expect(refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: pixelFormat | ERasterFlag.PALETTE_8, d3dFormat: ED3dFormat.P8, palette })])).code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
      expect(refuse(buildDictionary([buildTexture({ ...DXT1, rasterFormat: pixelFormat | ERasterFlag.PALETTE_8, palette })])).code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    }
  });

  it("should refuse a cube map that is not flagged as compressed, whatever its formats, as the game does", () => {
    const error = refuse(buildDictionary([buildTexture({ ...PLAIN, flags: ETextureFlag.ALPHA | ETextureFlag.CUBE_MAP })]));

    expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    expect(error.offset).toBe(52 + 72);
    expect(error.message).toBe("Texture 0 (\"cloud\") is a cube map that is not flagged as compressed, which the game refuses, at byte 124");
    expect(refuse(buildDictionary([buildTexture({ ...PLAIN, d3dFormat: 0, flags: ETextureFlag.CUBE_MAP })])).message).toContain("is a cube map");
  });

  it("should refuse the whole file for one texture in a format the game refuses, though it can read the others", () => {
    const bytes = buildDictionary([buildTexture(DXT1), buildTexture({ ...DXT3, flags: ETextureFlag.ALPHA }), buildTexture(PLAIN)]);
    const error = refuse(bytes);

    expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    expect(error.message).toMatch(/^Texture 1 \("\w+"\) is not flagged as compressed, /);
  });

  it("should tell of a format the game refuses before it tells of a palette or a level that is cut short", () => {
    const error = refuse(buildDictionary([buildTexture({ ...PLAIN, rasterFormat: EPixelFormat.RGBA_8888 | ERasterFlag.PALETTE_8, d3dFormat: ED3dFormat.A8R8G8B8, palette: new Uint8Array(3), levels: [] })]));

    expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
  });

  it("should return an error for bytes too short to hold a dictionary", () => {
    for (const length of [0, 1, 11]) {
      const error = refuse(buildDictionary([]).subarray(0, length));

      expect(error.code).toBe(EAssetErrorCode.NOT_A_DICTIONARY);
      expect(error.offset).toBe(0);
      expect(error.message).toBe(`The file is not a texture dictionary: it is ${length} bytes long, too short to hold one, at byte 0`);
    }
  });

  it("should return an error for a file that starts with another chunk", () => {
    const error = refuse(buildChunk(0x10, buildDictionary([])));

    expect(error.code).toBe(EAssetErrorCode.NOT_A_DICTIONARY);
    expect(error.message).toBe("The file is not a texture dictionary: it starts with a chunk of type 0x10, at byte 0");
  });

  it("should return an error for a file that is not made of chunks at all", () => {
    const png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52];

    expect(refuse(Uint8Array.from(png)).message).toBe("The file is not a texture dictionary: it starts with a chunk of type 0x474e5089, at byte 0");
  });

  it("should return an error for a file that is cut short, wherever it is cut", () => {
    const bytes = buildDictionary([DXT1, DXT3, DXT5, PLAIN].map(buildTexture));

    for (let length = 12; length < bytes.length; length++) {
      const error = refuse(bytes.subarray(0, length));

      expect(error.code).toBe(EAssetErrorCode.OVERRUN);
      expect(error.offset).toBe(0);
    }
  });

  it("should say how many bytes a dictionary that is cut short lacks", () => {
    const bytes = buildDictionary([buildTexture(DXT1)]);

    expect(refuse(bytes.subarray(0, 40)).message).toBe(`A chunk says ${bytes.length - 12} bytes follow its header, and 28 do, at byte 0`);
  });

  it("should return an error for a dictionary written by a RenderWare newer than the game's, or older than it reads", () => {
    for (const libraryId of [0x1C020037, 0x0C02FFFF]) {
      const bytes = buildChunk(0x16, join(buildChunk(0x01, [0, 0, 2, 0]), buildChunk(0x03)), libraryId);

      expect(refuse(bytes).code).toBe(EAssetErrorCode.UNSUPPORTED_VERSION);
    }
  });

  it("should return an error for a dictionary that has no struct", () => {
    const error = refuse(buildChunk(0x16, join(buildTexture(DXT1), buildChunk(0x03))));

    expect(error.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(error.offset).toBe(12);
  });

  it("should return an error for a dictionary whose struct is too short to count its textures", () => {
    const error = refuse(buildChunk(0x16, join(buildChunk(0x01, [1, 0, 2]), buildTexture(DXT1))));

    expect(error.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error.offset).toBe(24);
    expect(error.message).toBe("The struct of a dictionary takes 4 bytes, and 3 are there, at byte 24");
  });

  it("should return an error for a dictionary that holds fewer textures than it says", () => {
    const bytes = buildDictionary([DXT1, DXT3].map(buildTexture), 3);
    const error = refuse(bytes);

    expect(error.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(error.offset).toBe(bytes.length - 24);
    expect(error.message).toBe(`The dictionary says it holds 3 textures, and 2 are there, at byte ${bytes.length - 24}`);
  });

  it("should return an error for a chunk that says it is longer than the dictionary", () => {
    const texture = buildTexture(DXT1);
    const bytes = buildChunk(0x16, join(buildChunk(0x01, [1, 0, 2, 0]), texture.subarray(0, texture.length - 1)));
    const error = refuse(bytes);

    expect(error.code).toBe(EAssetErrorCode.OVERRUN);
    expect(error.offset).toBe(28);
  });

  it("should return an error for a texture written by a RenderWare newer than the game's, or older than it reads", () => {
    for (const libraryId of [0x1C020037, 0x0C02FFFF]) {
      const texture = buildChunk(0x15, buildChunk(0x01, buildTextureStruct(DXT1), libraryId));

      expect(refuse(buildDictionary([texture])).code).toBe(EAssetErrorCode.UNSUPPORTED_VERSION);
      expect(refuse(buildDictionary([buildChunk(0x15, buildTexture(DXT1).subarray(12), libraryId)])).code).toBe(EAssetErrorCode.UNSUPPORTED_VERSION);
    }
  });

  it("should return an error for a texture that has no struct", () => {
    const error = refuse(buildDictionary([buildChunk(0x15, buildChunk(0x03))]));

    expect(error.code).toBe(EAssetErrorCode.MISSING_CHUNK);
    expect(error.offset).toBe(40);
  });

  it("should return an error for a texture whose struct is too short to hold its header", () => {
    const error = refuse(buildDictionary([buildChunk(0x15, buildChunk(0x01, buildTextureStruct(DXT1).subarray(0, 87)))]));

    expect(error.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error.offset).toBe(52);
    expect(error.message).toBe("The header of texture 0 takes 88 bytes, and 87 are there, at byte 52");
  });

  it("should return an error for a texture written for another platform, as the game refuses it", () => {
    for (const platform of [8, 5, 0x00325350]) {
      const error = refuse(buildDictionary([buildTexture(DXT1), buildTexture({ ...DXT3, platform })]));

      expect(error.code).toBe(EAssetErrorCode.UNSUPPORTED_PLATFORM);
      expect(error.message).toContain(`Texture 1 is written for platform ${platform}, and the game reads only platform 9, Direct3D 9`);
    }
  });

  it("should return an error for a texture with a side of zero, or longer than a graphics card takes", () => {
    for (const [width, height] of [[0, 4], [4, 0], [16385, 4], [4, 65535]] as const) {
      const error = refuse(buildDictionary([buildTexture({ ...DXT1, width, height })]));

      expect(error.code).toBe(EAssetErrorCode.INVALID_SIZE);
      expect(error.offset).toBe(52 + 80);
      expect(error.message).toBe(`The size of texture 0 ("white") is ${width} by ${height}, and each side of a texture is from 1 to 16384, at byte 132`);
    }
  });

  it("should read a texture as long on a side as a graphics card takes", () => {
    const [texture] = parse(buildDictionary([buildTexture({ ...DXT1, width: 16384, height: 1 })])).textures;

    expect(texture?.width).toBe(16384);
  });

  it("should return an error for a palette that the struct is too short to hold", () => {
    const init = { ...PLAIN, rasterFormat: EPixelFormat.RGBA_8888 | ERasterFlag.PALETTE_8, d3dFormat: ED3dFormat.P8, palette: new Uint8Array(1023), levels: [] };
    const error = refuse(buildDictionary([buildTexture(init)]));

    expect(error.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error.offset).toBe(52 + 88);
    expect(error.message).toBe("The palette of texture 0 (\"cloud\") takes 1024 bytes, and 1023 are left, at byte 140");
  });

  it("should return an error for a level whose length the struct is too short to hold", () => {
    const error = refuse(buildDictionary([buildTexture({ ...DXT1, levelCount: 2, tail: [1, 2, 3] })]));

    expect(error.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error.offset).toBe(52 + 88 + 12);
    expect(error.message).toBe("The length of level 1 of texture 0 (\"white\") takes 4 bytes, and 3 are left, at byte 152");
  });

  it("should return an error for a level that says it is longer than the struct", () => {
    const level = [...toBytes(9, 4), 1, 2, 3, 4, 5, 6, 7, 8];
    const struct = buildTextureStruct({ ...DXT1, levels: [], levelCount: 1, tail: level });
    const error = refuse(buildDictionary([buildChunk(0x15, join(buildChunk(0x01, struct), buildChunk(0x03, [9, 9, 9, 9])))]));

    expect(error.code).toBe(EAssetErrorCode.OVERRUN);
    expect(error.offset).toBe(52 + 88);
    expect(error.message).toBe("Level 0 of texture 0 (\"white\") says it is 9 bytes long, and 8 are left, at byte 140");
  });

  it("should refuse the whole file when one of its textures cannot be read", () => {
    const bytes = buildDictionary([buildTexture(DXT1), buildTexture(DXT3), buildTexture({ ...PLAIN, platform: 8 })]);

    expect(refuse(bytes).code).toBe(EAssetErrorCode.UNSUPPORTED_PLATFORM);
  });
});

describe("findTexture", () => {
  const dictionary = parse(buildDictionary([
    buildTexture({ ...DXT1, name: "radar_ZERO" }),
    buildTexture({ ...DXT3, name: "Health" }),
    buildTexture({ ...PLAIN, name: "health", width: 2 }),
    buildTexture({ ...DXT1, name: [0x63, 0x61, 0x66, 0xE9] }),
  ]));

  it("should find a texture by its name", () => {
    expect(findTexture(dictionary, "radar_ZERO")?.name).toBe("radar_ZERO");
  });

  it("should find a texture whatever the case of the letters", () => {
    expect(findTexture(dictionary, "RADAR_zero")?.name).toBe("radar_ZERO");
    expect(findTexture(dictionary, "radar_zero")?.name).toBe("radar_ZERO");
  });

  it("should take the last of the textures that have the name, as the game does", () => {
    expect(findTexture(dictionary, "HEALTH")?.name).toBe("health");
    expect(findTexture(dictionary, "Health")?.format).toBe(ETextureFormat.RGBA_8888);
  });

  it("should tell letters beyond a to z apart by their case, as the game does", () => {
    expect(findTexture(dictionary, "CAF\u00E9")?.name).toBe("caf\u00E9");
    expect(findTexture(dictionary, "caf\u00C9")).toBeNull();
  });

  it("should return null for a name no texture has", () => {
    expect(findTexture(dictionary, "radar")).toBeNull();
    expect(findTexture(dictionary, "radar_zero ")).toBeNull();
    expect(findTexture(dictionary, "")).toBeNull();
    expect(findTexture({ textures: [] }, "health")).toBeNull();
  });
});
