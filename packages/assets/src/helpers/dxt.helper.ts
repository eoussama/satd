import type { TResult } from "@eoussama/core";

import type { AssetError } from "../errors/index.ts";

import { unpack565 } from "./color.helper.ts";
import { checkLevel } from "./level.helper.ts";



/**
 * @description
 * How many pixels a block is wide, and as many tall
 */
const BLOCK_SIDE = 4;

/**
 * @description
 * How many pixels a block holds
 */
const BLOCK_PIXELS = BLOCK_SIDE * BLOCK_SIDE;

/**
 * @description
 * How long a color block is, in bytes: two colors of 2 bytes, then 2 bits for each pixel.
 * It is the whole of a DXT1 block.
 */
const COLOR_BLOCK_SIZE = 8;

/**
 * @description
 * How long a DXT3 or a DXT5 block is, in bytes: 8 bytes of alpha, then a color block
 */
const ALPHA_BLOCK_SIZE = 16;

/**
 * @description
 * A function that decodes one block: it reads the block at a place in the data of a level,
 * and writes its 16 colors, 0xRRGGBBAA, row by row
 */
type TBlockDecoder = (source: DataView, offset: number, block: DataView) => void;

/**
 * @description
 * Blend two opaque colors, each channel on its own, rounding to the nearest level
 *
 * @param first - The first color, 0xRRGGBBAA
 * @param second - The second color, 0xRRGGBBAA
 * @param weight - How many parts of the blend the first color makes
 * @param parts - How many parts the blend has
 * @returns The blend, which is opaque
 */
function blend(first: number, second: number, weight: number, parts: number): number {
  let color = 0xFF;

  for (let shift = 8; shift <= 24; shift += 8) {
    const sum = ((first >>> shift) & 0xFF) * weight + ((second >>> shift) & 0xFF) * (parts - weight);

    // A shift by 24 would turn a red above 127 negative, which a multiplication does not.
    color += Math.floor((sum + (parts >> 1)) / parts) * 2 ** shift;
  }

  return color;
}

/**
 * @description
 * Give an opaque color the alpha of its pixel
 *
 * @param color - The color, 0xRRGGBBAA, whose alpha is 255
 * @param alpha - The alpha of the pixel, from 0 to 255
 * @returns The color with that alpha
 */
function withAlpha(color: number, alpha: number): number {
  return color - 0xFF + alpha;
}

/**
 * @description
 * Read the four colors the pixels of a color block choose from.
 * The first two are stored. The other two are blends of them, a third of the way from each,
 * unless the block is one of DXT1 whose first color is not the greater as a number:
 * then the third is halfway between them, and the fourth is transparent black.
 *
 * @param source - The data of the level
 * @param offset - Where the color block starts
 * @param colors - Where the four colors are written, 0xRRGGBBAA
 * @param isDxt1 - Whether the block is one of DXT1, the only format with the transparent color
 */
function readColors(source: DataView, offset: number, colors: DataView, isDxt1: boolean): void {
  const firstWord = source.getUint16(offset, true);
  const secondWord = source.getUint16(offset + 2, true);
  const first = unpack565(firstWord);
  const second = unpack565(secondWord);
  const hasFourColors = !isDxt1 || firstWord > secondWord;

  colors.setUint32(0, first);
  colors.setUint32(4, second);
  colors.setUint32(8, hasFourColors ? blend(first, second, 2, 3) : blend(first, second, 1, 2));
  colors.setUint32(12, hasFourColors ? blend(first, second, 1, 3) : 0);
}

/**
 * @description
 * Read the eight alphas the pixels of a DXT5 block choose from.
 * The first two are stored. When the first is the greater, the other six are spread evenly between them.
 * Otherwise four are, and the last two are 0 and 255.
 *
 * @param source - The data of the level
 * @param offset - Where the block starts
 * @param alphas - Where the eight alphas are written
 */
function readAlphas(source: DataView, offset: number, alphas: DataView): void {
  const first = source.getUint8(offset);
  const second = source.getUint8(offset + 1);
  const parts = first > second ? 7 : 5;

  alphas.setUint8(0, first);
  alphas.setUint8(1, second);
  alphas.setUint8(6, 0);
  alphas.setUint8(7, 255);

  for (let index = 2; index <= parts; index++) {
    alphas.setUint8(index, Math.floor(((parts + 1 - index) * first + (index - 1) * second + (parts >> 1)) / parts));
  }
}

/**
 * @description
 * Decode a level stored as blocks of 4 by 4 pixels, row by row from the top left.
 * When a side is not a multiple of 4, the pixels of the last blocks that fall outside the level are dropped.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @param size - How long a block is, in bytes
 * @param decode - What decodes one block
 * @returns The pixels of the level, or an error if its size is not one a texture has or its data is too short
 */
function decodeBlocks(data: Uint8Array, width: number, height: number, size: number, decode: TBlockDecoder): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  const columns = Math.ceil(width / BLOCK_SIDE);
  const rows = Math.ceil(height / BLOCK_SIDE);
  const error = checkLevel(data, width, height, columns * rows * size);

  if (error !== null) {
    return [error, null];
  }

  const source = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const pixels = new Uint8Array(width * height * 4);
  const target = new DataView(pixels.buffer);
  const block = new DataView(new ArrayBuffer(BLOCK_PIXELS * 4));

  for (let row = 0; row < rows; row++) {
    const top = row * BLOCK_SIDE;
    const bottom = Math.min(top + BLOCK_SIDE, height);

    for (let column = 0; column < columns; column++) {
      const left = column * BLOCK_SIDE;
      const right = Math.min(left + BLOCK_SIDE, width);

      decode(source, (row * columns + column) * size, block);

      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          target.setUint32((y * width + x) * 4, block.getUint32(((y - top) * BLOCK_SIDE + x - left) * 4));
        }
      }
    }
  }

  return [null, pixels];
}

/**
 * @description
 * Decode a level of DXT1 to red, green, blue and alpha.
 * A block of 8 bytes holds two colors and, for each pixel, which of four colors it takes.
 * A pixel is opaque unless it takes the fourth color of a block whose first color is not the greater,
 * which is how DXT1 holds its one bit of alpha.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decodeDxt1(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  const colors = new DataView(new ArrayBuffer(16));

  return decodeBlocks(data, width, height, COLOR_BLOCK_SIZE, (source, offset, block) => {
    readColors(source, offset, colors, true);

    const choices = source.getUint32(offset + 4, true);

    for (let pixel = 0; pixel < BLOCK_PIXELS; pixel++) {
      block.setUint32(pixel * 4, colors.getUint32(((choices >>> (pixel * 2)) & 0x3) * 4));
    }
  });
}

/**
 * @description
 * Decode a level of DXT3 to red, green, blue and alpha.
 * A block of 16 bytes holds 4 bits of alpha for each pixel, then a color block that always has four colors.
 * The 4 bits become 8 by multiplying by 17.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decodeDxt3(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  const colors = new DataView(new ArrayBuffer(16));

  return decodeBlocks(data, width, height, ALPHA_BLOCK_SIZE, (source, offset, block) => {
    readColors(source, offset + 8, colors, false);

    const choices = source.getUint32(offset + 12, true);

    for (let pixel = 0; pixel < BLOCK_PIXELS; pixel++) {
      const alpha = ((source.getUint8(offset + (pixel >> 1)) >> ((pixel & 0x1) * 4)) & 0xF) * 17;

      block.setUint32(pixel * 4, withAlpha(colors.getUint32(((choices >>> (pixel * 2)) & 0x3) * 4), alpha));
    }
  });
}

/**
 * @description
 * Decode a level of DXT5 to red, green, blue and alpha.
 * A block of 16 bytes holds two alphas and, for each pixel, 3 bits that say which of eight alphas it takes,
 * then a color block that always has four colors.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The pixels of the level, 4 bytes each, row by row from the top left, or an error if the level cannot be decoded
 */
export function decodeDxt5(data: Uint8Array, width: number, height: number): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  const colors = new DataView(new ArrayBuffer(16));
  const alphas = new DataView(new ArrayBuffer(8));

  return decodeBlocks(data, width, height, ALPHA_BLOCK_SIZE, (source, offset, block) => {
    readAlphas(source, offset, alphas);
    readColors(source, offset + 8, colors, false);

    // The 48 bits of alpha choices are read as two halves of 24, one for each 8 pixels.
    const firstHalf = source.getUint16(offset + 2, true) | (source.getUint8(offset + 4) << 16);
    const secondHalf = source.getUint16(offset + 5, true) | (source.getUint8(offset + 7) << 16);
    const choices = source.getUint32(offset + 12, true);

    for (let pixel = 0; pixel < BLOCK_PIXELS; pixel++) {
      const half = pixel < BLOCK_PIXELS / 2 ? firstHalf : secondHalf;
      const alpha = alphas.getUint8((half >> ((pixel & 0x7) * 3)) & 0x7);

      block.setUint32(pixel * 4, withAlpha(colors.getUint32(((choices >>> (pixel * 2)) & 0x3) * 4), alpha));
    }
  });
}

/**
 * @description
 * Give back plain color to pixels whose color was multiplied by their alpha, as DXT2 and DXT4 store them.
 * Each channel of a pixel whose alpha is from 1 to 254 is multiplied by 255, divided by that alpha,
 * rounded and held to 255. The other pixels are left as they are.
 *
 * @param pixels - The pixels, 4 bytes each: red, green, blue and alpha
 * @returns The same pixels with plain color, in an array of their own
 */
export function unpremultiply(pixels: Uint8Array): Uint8Array<ArrayBuffer> {
  const plain = new Uint8Array(pixels);
  const view = new DataView(plain.buffer);

  for (let offset = 0; offset + 4 <= plain.length; offset += 4) {
    const alpha = view.getUint8(offset + 3);

    if (alpha > 0 && alpha < 255) {
      for (let channel = offset; channel < offset + 3; channel++) {
        view.setUint8(channel, Math.min(Math.round(view.getUint8(channel) * 255 / alpha), 255));
      }
    }
  }

  return plain;
}
