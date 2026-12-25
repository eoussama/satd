import type { TResult } from "@eoussama/core";

import { PALETTE_8_SIZE } from "../consts/index.ts";
import { EAssetErrorCode } from "../enums/index.ts";
import { AssetError } from "../errors/index.ts";
import { unpack555, unpack565, unpack1555, unpack4444 } from "./color.helper.ts";
import { checkLevel } from "./level.helper.ts";



/**
 * @description
 * A function that reads the pixel at a place in the data of a level, and gives its color, 0xRRGGBBAA
 */
type TPixelReader = (source: DataView, offset: number) => number;

/**
 * @description
 * Decode a level that stores its pixels one after the other, each in as many bytes as the next, with no gap between rows
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @param size - How many bytes a pixel takes
 * @param read - What reads one pixel
 * @returns The pixels of the level, or an error if its size is not one a texture has or its data is too short
 */
function decodePixels(data: Uint8Array, width: number, height: number, size: number, read: TPixelReader): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  const count = width * height;
  const error = checkLevel(data, width, height, count * size);

  if (error !== null) {
    return [error, null];
  }

  const source = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const pixels = new Uint8Array(count * 4);
  const target = new DataView(pixels.buffer);

  for (let index = 0; index < count; index++) {
    target.setUint32(index * 4, read(source, index * size));
  }

  return [null, pixels];
}

/**
 * @description
 * Decode a level of 8888 to red, green, blue and alpha.
 * A pixel is 4 bytes: blue, green, red and alpha.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decode8888(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  return decodePixels(data, width, height, 4, (source, offset) => {
    // Read as one little-endian number, the pixel is 0xAARRGGBB, so its alpha goes from the top to the bottom.
    const pixel = source.getUint32(offset, true);

    return ((pixel << 8) | (pixel >>> 24)) >>> 0;
  });
}

/**
 * @description
 * Decode a level of 888 to red, green, blue and alpha.
 * A pixel is 4 bytes: blue, green, red and one that is unused, so every pixel is opaque.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decode888(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  return decodePixels(data, width, height, 4, (source, offset) => ((source.getUint32(offset, true) << 8) | 0xFF) >>> 0);
}

/**
 * @description
 * Decode a level of 565 to red, green, blue and alpha.
 * A pixel is a little-endian word with 5 bits of red, 6 of green and 5 of blue, and is opaque.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decode565(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  return decodePixels(data, width, height, 2, (source, offset) => unpack565(source.getUint16(offset, true)));
}

/**
 * @description
 * Decode a level of 555 to red, green, blue and alpha.
 * A pixel is a little-endian word with 5 bits each of red, green and blue, and is opaque.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decode555(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  return decodePixels(data, width, height, 2, (source, offset) => unpack555(source.getUint16(offset, true)));
}

/**
 * @description
 * Decode a level of 1555 to red, green, blue and alpha.
 * A pixel is a little-endian word with 1 bit of alpha and 5 bits each of red, green and blue.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decode1555(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  return decodePixels(data, width, height, 2, (source, offset) => unpack1555(source.getUint16(offset, true)));
}

/**
 * @description
 * Decode a level of 4444 to red, green, blue and alpha.
 * A pixel is a little-endian word with 4 bits each of alpha, red, green and blue.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decode4444(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  return decodePixels(data, width, height, 2, (source, offset) => unpack4444(source.getUint16(offset, true)));
}

/**
 * @description
 * Decode a level of luminance 8 to red, green, blue and alpha.
 * A pixel is one byte, a gray level that is taken for red, green and blue, and is opaque.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decodeLuminance8(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  return decodePixels(data, width, height, 1, (source, offset) => source.getUint8(offset) * 0x01010100 + 0xFF);
}

/**
 * @description
 * Decode a level that has an 8-bit palette to red, green, blue and alpha.
 * A pixel is one byte, the number of one of the 256 colors of the palette.
 * Whether the alpha of a color counts is for the caller to say, since it is the graphics card that decides.
 * The game hands the palette to the card as the file has it, alpha included, whether its colors are 8888 or 888
 * and whatever the header flags. A card whose palettes hold alpha draws it, and it is the only kind the game
 * makes a texture with an 8888 palette on. A card whose palettes hold none draws every color opaque.
 *
 * @param data - The bytes of the level
 * @param palette - The palette: 256 colors of 4 bytes each, red, green, blue and alpha
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @param hasAlpha - Whether the alpha of the colors counts, as it does on a graphics card whose palettes hold alpha. Without it every pixel is opaque
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded or the palette is short
 */
export function decodePalette8(data: Uint8Array, palette: Uint8Array, width: number, height: number, hasAlpha: boolean): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  if (palette.length < PALETTE_8_SIZE) {
    return [new AssetError(EAssetErrorCode.TRUNCATED, `An 8-bit palette takes ${PALETTE_8_SIZE} bytes, and ${palette.length} are there`), null];
  }

  const colors = new DataView(palette.buffer, palette.byteOffset, palette.byteLength);

  return decodePixels(data, width, height, 1, (source, offset) => {
    const color = colors.getUint32(source.getUint8(offset) * 4);

    return hasAlpha ? color : (color | 0xFF) >>> 0;
  });
}
