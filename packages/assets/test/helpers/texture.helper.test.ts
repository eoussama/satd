import type { TTextureFormat } from "../../src/enums/texture-format.enum.ts";
import type { ITexture } from "../../src/types/texture.type.ts";

import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { ETextureFormat } from "../../src/enums/texture-format.enum.ts";
import { AssetError } from "../../src/errors/asset.error.ts";
import { isAlphaTexture } from "../../src/helpers/alpha.helper.ts";
import { decodeDxt1, decodeDxt3, decodeDxt5, unpremultiply } from "../../src/helpers/dxt.helper.ts";
import { decode555, decode565, decode888, decode1555, decode4444, decode8888, decodeLuminance8, decodePalette8 } from "../../src/helpers/pixel.helper.ts";
import { decodeTexture } from "../../src/helpers/texture.helper.ts";



/**
 * @description
 * A block of 16 bytes that is no special case of any layout: every pixel differs, in its color and in its alpha
 */
const DATA = Uint8Array.from([0x80, 0x21, 0x53, 0x64, 0x97, 0xA8, 0xDB, 0xEC, 0x34, 0x7B, 0x12, 0x39, 0xE4, 0x1B, 0x27, 0xD8]);

/**
 * @description
 * A palette in which every color differs from the others, and none is opaque
 */
const PALETTE = Uint8Array.from({ length: 1024 }, (_, index) => (index * 7 + 3) % 251);

/**
 * @description
 * Create a texture of 4 by 4 with one level, which holds the 16 test bytes, in a layout
 *
 * @param format - The layout the texture is in, or null for one the game does not read
 * @param init - Whatever else differs
 * @returns The texture
 */
function make(format: ITexture["format"], init: Partial<ITexture> = {}): ITexture {
  return {
    name: "sprite",
    maskName: "",
    filterMode: 1,
    addressU: 1,
    addressV: 1,
    rasterFormat: 0x0300,
    d3dFormat: 0x33545844,
    width: 4,
    height: 4,
    depth: 16,
    hasAlpha: true,
    isCompressed: true,
    format,
    palette: null,
    levels: [{ width: 4, height: 4, data: DATA }],
    ...init,
  };
}

/**
 * @description
 * Create a texture of 2 by 2 with one level, which holds the first of the 16 test bytes, in a layout that is not compressed
 *
 * @param format - The layout the texture is in
 * @param init - Whatever else differs
 * @returns The texture
 */
function makePlain(format: TTextureFormat, init: Partial<ITexture> = {}): ITexture {
  return make(format, { width: 2, height: 2, isCompressed: false, levels: [{ width: 2, height: 2, data: DATA }], ...init });
}

describe("decodeTexture", () => {
  it("should decode a DXT1 texture as DXT1", () => {
    expect(decodeTexture(make(ETextureFormat.DXT1))).toEqual([null, { width: 4, height: 4, pixels: decodeDxt1(DATA, 4, 4)[1] }]);
  });

  it("should decode a DXT3 texture as DXT3", () => {
    expect(decodeTexture(make(ETextureFormat.DXT3))).toEqual([null, { width: 4, height: 4, pixels: decodeDxt3(DATA, 4, 4)[1] }]);
  });

  it("should decode a DXT5 texture as DXT5", () => {
    expect(decodeTexture(make(ETextureFormat.DXT5))).toEqual([null, { width: 4, height: 4, pixels: decodeDxt5(DATA, 4, 4)[1] }]);
  });

  it("should decode a DXT2 texture as DXT3, and give its pixels their plain color back", () => {
    const [, premultiplied] = decodeDxt3(DATA, 4, 4);
    const [error, image] = decodeTexture(make(ETextureFormat.DXT2));

    expect(error).toBeNull();
    expect(image?.pixels).toEqual(unpremultiply(premultiplied ?? new Uint8Array(0)));
    expect(image?.pixels).not.toEqual(premultiplied);
  });

  it("should decode a DXT4 texture as DXT5, and give its pixels their plain color back", () => {
    const [, premultiplied] = decodeDxt5(DATA, 4, 4);
    const [error, image] = decodeTexture(make(ETextureFormat.DXT4));

    expect(error).toBeNull();
    expect(image?.pixels).toEqual(unpremultiply(premultiplied ?? new Uint8Array(0)));
    expect(image?.pixels).not.toEqual(premultiplied);
  });

  it("should give a pixel of DXT2 the color it had before it was multiplied by its alpha", () => {
    // An alpha of 8 of 15, which is 136, on a color of 123, 125, 123.
    const data = Uint8Array.from([0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xEF, 0x7B, 0xEF, 0x7B, 0x00, 0x00, 0x00, 0x00]);
    const texture = make(ETextureFormat.DXT2, { width: 1, height: 1, levels: [{ width: 1, height: 1, data }] });

    expect(decodeTexture(texture)).toEqual([null, { width: 1, height: 1, pixels: Uint8Array.from([231, 234, 231, 136]) }]);
  });

  it("should decode each layout that is not compressed with its own decoder", () => {
    const decoders = [
      [ETextureFormat.RGBA_8888, decode8888],
      [ETextureFormat.RGB_888, decode888],
      [ETextureFormat.RGB_565, decode565],
      [ETextureFormat.RGB_555, decode555],
      [ETextureFormat.RGBA_1555, decode1555],
      [ETextureFormat.RGBA_4444, decode4444],
      [ETextureFormat.LUMINANCE_8, decodeLuminance8],
    ] as const;
    const decoded = decoders.map(([format, decode]) => {
      const [error, image] = decodeTexture(makePlain(format));

      expect(error, format).toBeNull();
      expect(image, format).toEqual({ width: 2, height: 2, pixels: decode(DATA, 2, 2)[1] });

      return image?.pixels.join();
    });

    expect(new Set(decoded).size).toBe(decoders.length);
  });

  it("should decode a paletted texture with its palette, and with the alpha of its colors when they are 8888, whatever its header flags", () => {
    for (const hasAlpha of [true, false]) {
      const [error, image] = decodeTexture(makePlain(ETextureFormat.PALETTE_8, { palette: PALETTE, rasterFormat: 0x2500, d3dFormat: 41, hasAlpha }));

      expect(error).toBeNull();
      expect(image?.pixels).toEqual(decodePalette8(DATA, PALETTE, 2, 2, true)[1]);
      expect(image?.pixels[3]).not.toBe(255);
    }
  });

  it("should decode a paletted texture as opaque when its colors are 888, whatever its header flags", () => {
    for (const hasAlpha of [true, false]) {
      const [error, image] = decodeTexture(makePlain(ETextureFormat.PALETTE_8, { palette: PALETTE, rasterFormat: 0x2600, d3dFormat: 41, hasAlpha }));

      expect(error).toBeNull();
      expect(image?.pixels).toEqual(decodePalette8(DATA, PALETTE, 2, 2, false)[1]);
      expect(image?.pixels[3]).toBe(255);
    }
  });

  it("should give a paletted texture alpha in its pixels exactly when the game takes it to have alpha", () => {
    for (const rasterFormat of [0x2500, 0x2600, 0xA500, 0xA600]) {
      for (const hasAlpha of [true, false]) {
        const texture = makePlain(ETextureFormat.PALETTE_8, { palette: PALETTE, rasterFormat, d3dFormat: 41, hasAlpha });
        const [, image] = decodeTexture(texture);
        const isOpaque = image?.pixels.every((value, index) => index % 4 !== 3 || value === 255);

        expect(isOpaque).toBe(!isAlphaTexture(texture));
      }
    }
  });

  it("should decode the level at full size when it is not told which", () => {
    const small = { width: 2, height: 2, data: DATA.subarray(8) };
    const texture = make(ETextureFormat.DXT1, { levels: [{ width: 4, height: 4, data: DATA }, small] });

    expect(decodeTexture(texture)).toEqual(decodeTexture(texture, 0));
    expect(decodeTexture(texture)[1]?.width).toBe(4);
  });

  it("should decode the level it is asked for, at the size of that level", () => {
    const small = { width: 2, height: 2, data: DATA.subarray(8) };
    const texture = make(ETextureFormat.DXT1, { levels: [{ width: 4, height: 4, data: DATA }, small] });

    expect(decodeTexture(texture, 1)).toEqual([null, { width: 2, height: 2, pixels: decodeDxt1(DATA.subarray(8), 2, 2)[1] }]);
  });

  it("should return an error for a level the texture does not have", () => {
    const texture = make(ETextureFormat.DXT1);

    for (const level of [1, 5, -1, 0.5, Number.NaN]) {
      const [error, image] = decodeTexture(texture, level);

      expect(error).toBeInstanceOf(AssetError);
      expect(error?.code).toBe(EAssetErrorCode.MISSING_LEVEL);
      expect(error?.offset).toBeNull();
      expect(image).toBeNull();
    }
  });

  it("should return an error for a texture that has no level at all", () => {
    const [error, image] = decodeTexture(make(ETextureFormat.DXT1, { levels: [] }));

    expect(error?.code).toBe(EAssetErrorCode.MISSING_LEVEL);
    expect(error?.message).toBe("Texture \"sprite\" has 0 levels, and level 0 was asked for");
    expect(image).toBeNull();
  });

  it("should return an error for a texture whose header names no layout the game reads", () => {
    const [error, image] = decodeTexture(make(null, { isCompressed: false }));

    expect(error?.code).toBe(EAssetErrorCode.UNSUPPORTED_FORMAT);
    expect(error?.message).toBe("Level 0 of texture \"sprite\" cannot be decoded. Its header names no layout the game reads: raster format 0x300, Direct3D format 0x33545844, not flagged as compressed");
    expect(image).toBeNull();
  });

  it("should say of a texture it cannot decode whether it is flagged as compressed", () => {
    const [error] = decodeTexture(make(null, { rasterFormat: 0x0200, d3dFormat: 23 }));

    expect(error?.message).toBe("Level 0 of texture \"sprite\" cannot be decoded. Its header names no layout the game reads: raster format 0x200, Direct3D format 0x17, flagged as compressed");
  });

  it("should return the error of the decoder, with the name of the texture and the level before it", () => {
    const texture = make(ETextureFormat.DXT3, { name: "font1", levels: [{ width: 4, height: 4, data: DATA }, { width: 2, height: 2, data: DATA.subarray(1) }] });
    const [error, image] = decodeTexture(texture, 1);

    expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error?.message).toBe("Level 1 of texture \"font1\" cannot be decoded. A level of 2 by 2 takes 16 bytes, and 15 are there");
    expect(image).toBeNull();
  });

  it("should return the error of the decoder for a level whose color was multiplied by its alpha, too", () => {
    for (const format of [ETextureFormat.DXT2, ETextureFormat.DXT4]) {
      const [error, image] = decodeTexture(make(format, { levels: [{ width: 4, height: 4, data: DATA.subarray(1) }] }));

      expect(error?.code, format).toBe(EAssetErrorCode.TRUNCATED);
      expect(image).toBeNull();
    }
  });

  it("should return an error for a level whose size is not one a texture can have", () => {
    const texture = make(ETextureFormat.DXT1, { levels: [{ width: 0, height: 4, data: DATA }] });

    expect(decodeTexture(texture)[0]?.code).toBe(EAssetErrorCode.INVALID_SIZE);
  });

  it("should return an error for a paletted texture that has no palette", () => {
    const [error] = decodeTexture(makePlain(ETextureFormat.PALETTE_8));

    expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error?.message).toBe("Level 0 of texture \"sprite\" cannot be decoded. An 8-bit palette takes 1024 bytes, and 0 are there");
  });

  it("should decode again each time it is asked, into pixels of their own", () => {
    const texture = make(ETextureFormat.DXT1);
    const [, first] = decodeTexture(texture);
    const [, second] = decodeTexture(texture);

    expect(first?.pixels).toEqual(second?.pixels);
    expect(first?.pixels).not.toBe(second?.pixels);
  });

  it("should leave the data of the texture as it is", () => {
    const data = DATA.slice();

    for (const format of Object.values(ETextureFormat)) {
      decodeTexture(make(format, { palette: PALETTE, levels: [{ width: 2, height: 2, data }] }));
    }

    expect(data).toEqual(DATA);
  });
});
