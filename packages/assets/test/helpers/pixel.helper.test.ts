import type { TResult } from "@eoussama/core";

import type { AssetError } from "../../src/errors/asset.error.ts";

import { describe, expect, it } from "vitest";

import { EAssetErrorCode } from "../../src/enums/asset-error-code.enum.ts";
import { decode555, decode565, decode888, decode1555, decode4444, decode8888, decodeLuminance8, decodePalette8 } from "../../src/helpers/pixel.helper.ts";



/**
 * @description
 * A decoder of a layout that has no palette
 */
type TDecoder = (data: Uint8Array, width: number, height: number) => TResult<AssetError, Uint8Array<ArrayBuffer>>;

/**
 * @description
 * Each decoder that has no palette, after its name and with how many bytes a pixel takes in its layout
 */
const DECODERS: ReadonlyArray<readonly [name: string, decode: TDecoder, size: number]> = [
  ["decode8888", decode8888, 4],
  ["decode888", decode888, 4],
  ["decode565", decode565, 2],
  ["decode555", decode555, 2],
  ["decode1555", decode1555, 2],
  ["decode4444", decode4444, 2],
  ["decodeLuminance8", decodeLuminance8, 1],
];

/**
 * @description
 * A palette whose colors 0, 1 and 255 are set, and whose other colors are transparent black
 */
const PALETTE = new Uint8Array(1024);

PALETTE.set([1, 2, 3, 4], 0);
PALETTE.set([10, 20, 30, 40], 4);
PALETTE.set([250, 251, 252, 253], 1020);

describe("decode8888", () => {
  it("should read blue, green, red and alpha, in that order", () => {
    const data = Uint8Array.from([0x10, 0x20, 0x30, 0x40, 0xFF, 0x00, 0x00, 0x80]);

    expect(decode8888(data, 2, 1)).toEqual([null, Uint8Array.from([0x30, 0x20, 0x10, 0x40, 0x00, 0x00, 0xFF, 0x80])]);
  });

  it("should keep the color of a pixel whose alpha is zero", () => {
    expect(decode8888(Uint8Array.from([1, 2, 3, 0]), 1, 1)).toEqual([null, Uint8Array.from([3, 2, 1, 0])]);
  });

  it("should read the rows from top to bottom", () => {
    const data = Uint8Array.from([1, 0, 0, 255, 2, 0, 0, 255, 3, 0, 0, 255, 4, 0, 0, 255, 5, 0, 0, 255, 6, 0, 0, 255]);

    expect(decode8888(data, 3, 2)).toEqual([null, Uint8Array.from([0, 0, 1, 255, 0, 0, 2, 255, 0, 0, 3, 255, 0, 0, 4, 255, 0, 0, 5, 255, 0, 0, 6, 255])]);
  });
});

describe("decode888", () => {
  it("should read blue, green and red, and make every pixel opaque whatever the fourth byte is", () => {
    const data = Uint8Array.from([0x10, 0x20, 0x30, 0x00, 0xFF, 0x00, 0x00, 0x80]);

    expect(decode888(data, 1, 2)).toEqual([null, Uint8Array.from([0x30, 0x20, 0x10, 0xFF, 0x00, 0x00, 0xFF, 0xFF])]);
  });
});

describe("decode565", () => {
  it("should read each pixel as a little-endian 565 word", () => {
    // Red, green, blue, then red 00001, green 000001 and blue 10000.
    const data = Uint8Array.from([0x00, 0xF8, 0xE0, 0x07, 0x1F, 0x00, 0x30, 0x08]);

    expect(decode565(data, 2, 2)).toEqual([null, Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 8, 4, 132, 255])]);
  });
});

describe("decode555", () => {
  it("should read each pixel as a little-endian 555 word, and make it opaque", () => {
    // Red, green with bit 15 set, blue, then red 00001, green 00011 and blue 10000.
    const data = Uint8Array.from([0x00, 0x7C, 0xE0, 0x83, 0x1F, 0x00, 0x70, 0x04]);

    expect(decode555(data, 4, 1)).toEqual([null, Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 8, 24, 132, 255])]);
  });
});

describe("decode1555", () => {
  it("should read each pixel as a little-endian 1555 word, visible only when bit 15 is set", () => {
    // Opaque red, invisible green, opaque blue, invisible white.
    const data = Uint8Array.from([0x00, 0xFC, 0xE0, 0x03, 0x1F, 0x80, 0xFF, 0x7F]);

    expect(decode1555(data, 2, 2)).toEqual([null, Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 0, 0, 0, 255, 255, 255, 255, 255, 0])]);
  });
});

describe("decode4444", () => {
  it("should read each pixel as a little-endian 4444 word, alpha first", () => {
    const data = Uint8Array.from([0x34, 0x12, 0x00, 0xF0, 0xFF, 0x0F]);

    expect(decode4444(data, 3, 1)).toEqual([null, Uint8Array.from([0x22, 0x33, 0x44, 0x11, 0, 0, 0, 255, 255, 255, 255, 0])]);
  });
});

describe("decodeLuminance8", () => {
  it("should take each byte for the red, the green and the blue of an opaque pixel", () => {
    expect(decodeLuminance8(Uint8Array.from([0, 128, 255]), 3, 1)).toEqual([null, Uint8Array.from([0, 0, 0, 255, 128, 128, 128, 255, 255, 255, 255, 255])]);
  });
});

describe("decodePalette8", () => {
  it("should take each byte for the number of a color of the palette", () => {
    const [error, pixels] = decodePalette8(Uint8Array.from([0, 1, 255, 2]), PALETTE, 2, 2, true);

    expect(error).toBeNull();
    expect(pixels).toEqual(Uint8Array.from([1, 2, 3, 4, 10, 20, 30, 40, 250, 251, 252, 253, 0, 0, 0, 0]));
  });

  it("should make every pixel opaque when the texture is not flagged as having alpha", () => {
    const [error, pixels] = decodePalette8(Uint8Array.from([0, 1, 255, 2]), PALETTE, 2, 2, false);

    expect(error).toBeNull();
    expect(pixels).toEqual(Uint8Array.from([1, 2, 3, 255, 10, 20, 30, 255, 250, 251, 252, 255, 0, 0, 0, 255]));
  });

  it("should read a palette that is a view on a longer buffer", () => {
    const palette = Uint8Array.from([9, 9, ...PALETTE]).subarray(2);

    expect(decodePalette8(Uint8Array.from([1]), palette, 1, 1, true)).toEqual([null, Uint8Array.from([10, 20, 30, 40])]);
  });

  it("should ignore what follows the 256 colors of the palette", () => {
    const palette = Uint8Array.from([...PALETTE, 7, 7, 7, 7]);

    expect(decodePalette8(Uint8Array.from([255]), palette, 1, 1, true)).toEqual([null, Uint8Array.from([250, 251, 252, 253])]);
  });

  it("should return an error for a palette shorter than 256 colors", () => {
    const [error, pixels] = decodePalette8(Uint8Array.from([0]), PALETTE.subarray(0, 1023), 1, 1, true);

    expect(error?.code).toBe(EAssetErrorCode.TRUNCATED);
    expect(error?.message).toBe("An 8-bit palette takes 1024 bytes, and 1023 are there");
    expect(pixels).toBeNull();
  });

  it("should return an error for data shorter than one byte for each pixel", () => {
    expect(decodePalette8(Uint8Array.from([0, 1, 2]), PALETTE, 2, 2, true)[0]?.code).toBe(EAssetErrorCode.TRUNCATED);
  });

  it("should return an error for a size a texture cannot have", () => {
    expect(decodePalette8(Uint8Array.from([0, 1, 2]), PALETTE, 0, 2, true)[0]?.code).toBe(EAssetErrorCode.INVALID_SIZE);
  });
});

describe("every decoder of a layout that has no palette", () => {
  it("should return 4 bytes for each pixel", () => {
    for (const [, decode, size] of DECODERS) {
      const [error, pixels] = decode(new Uint8Array(6 * size), 3, 2);

      expect(error).toBeNull();
      expect(pixels).toHaveLength(24);
    }
  });

  it("should ignore what follows the pixels the level takes", () => {
    for (const [, decode, size] of DECODERS) {
      expect(decode(new Uint8Array(2 * size + 3), 2, 1)[1]).toHaveLength(8);
    }
  });

  it("should read from data that is a view on a longer buffer", () => {
    for (const [, decode, size] of DECODERS) {
      const data = new Uint8Array(3 + size).fill(0xFF);

      data.fill(0x00, 0, 3);

      expect(decode(data.subarray(3), 1, 1)).toEqual([null, Uint8Array.from([255, 255, 255, 255])]);
    }
  });

  it("should return an error for data that is one byte short, and say how many bytes the level takes", () => {
    for (const [name, decode, size] of DECODERS) {
      const [error, pixels] = decode(new Uint8Array(6 * size - 1), 3, 2);

      expect(error?.code, name).toBe(EAssetErrorCode.TRUNCATED);
      expect(error?.message, name).toBe(`A level of 3 by 2 takes ${6 * size} bytes, and ${6 * size - 1} are there`);
      expect(pixels).toBeNull();
    }
  });

  it("should return an error for a size a texture cannot have", () => {
    for (const [name, decode] of DECODERS) {
      expect(decode(new Uint8Array(64), 0, 1)[0]?.code, name).toBe(EAssetErrorCode.INVALID_SIZE);
      expect(decode(new Uint8Array(64), 1, 16385)[0]?.code, name).toBe(EAssetErrorCode.INVALID_SIZE);
      expect(decode(new Uint8Array(64), 1.5, 1)[0]?.code, name).toBe(EAssetErrorCode.INVALID_SIZE);
    }
  });
});
