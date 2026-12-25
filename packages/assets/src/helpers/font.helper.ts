import type { TResult } from "@eoussama/core";

import type { TFontDictionaryKind } from "../enums/index.ts";
import type { AssetError } from "../errors/index.ts";
import type { IAlphaMap, ITexture, ITextureDictionary } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";

import { STOCK_FONT_SHEET_SIZE, STOCK_FONT_SHEETS } from "../consts/index.ts";
import { EAddressMode, ED3dFormat, EFilterMode, EFontDictionaryKind, EPixelFormat, ETextureFormat } from "../enums/index.ts";
import { findTexture } from "./texture-dictionary.helper.ts";
import { decodeTexture } from "./texture.helper.ts";



/**
 * @description
 * How long the one level of a sheet of the stock fonts.txd is, in bytes: 16 bytes for each block of 4 by 4 pixels
 */
const STOCK_FONT_SHEET_LENGTH = (STOCK_FONT_SHEET_SIZE / 4) ** 2 * 16;

/**
 * @description
 * Turn a font sheet into the alpha map a renderer draws glyphs from: its full size, one byte for each pixel.
 * The alpha is kept exactly as the sheet has it. It is not rescaled, smoothed or cut off at a threshold,
 * since text in the game is as soft and as faint as these bytes make it.
 * The color is kept too when any pixel is not white.
 *
 * @param texture - The texture of the sheet, of any size and in any layout
 * @returns The alpha map, or an error if the texture cannot be decoded
 */
export function toAlphaMap(texture: ITexture): TResult<AssetError, IAlphaMap> {
  const [error, image] = decodeTexture(texture);

  if (error !== null) {
    return [error, null];
  }

  const { width, height, pixels } = image;
  const view = new DataView(pixels.buffer);
  const alpha = new Uint8Array(width * height);
  let isWhite = true;

  for (let index = 0; index < alpha.length; index++) {
    const color = view.getUint32(index * 4);

    alpha[index] = color & 0xFF;
    isWhite &&= color >= 0xFFFFFF00;
  }

  return [null, { width, height, alpha, pixels: isWhite ? null : pixels }];
}

/**
 * @description
 * Check if a texture is like a sheet of the stock fonts.txd, going by everything its header says but its name
 *
 * @param texture - The texture to check
 * @returns True if the size, the format, the one level and the sampling are those of a stock sheet, false otherwise
 */
function isStockSheet(texture: ITexture): boolean {
  return texture.maskName === ""
    && texture.filterMode === EFilterMode.NEAREST
    && texture.addressU === EAddressMode.WRAP
    && texture.addressV === EAddressMode.WRAP
    && texture.rasterFormat === EPixelFormat.RGBA_4444
    && texture.d3dFormat === ED3dFormat.DXT3
    && texture.width === STOCK_FONT_SHEET_SIZE
    && texture.height === STOCK_FONT_SHEET_SIZE
    && texture.depth === 16
    && texture.hasAlpha
    && texture.format === ETextureFormat.DXT3
    && texture.levels.length === 1
    && texture.levels[0]?.data.length === STOCK_FONT_SHEET_LENGTH;
}

/**
 * @description
 * Tell what a dictionary is next to the stock fonts.txd, so that a user can be told what they loaded.
 * It goes by the headers of the textures, not by their pixels: a dictionary whose glyphs were redrawn
 * in the names, sizes and formats of the stock file is told as stock. Only a hash of the file tells those apart.
 *
 * @param dictionary - The dictionary to tell about
 * @returns Whether it is not a fonts.txd, one that differs from the stock file, or one that looks like it
 */
export function identifyFonts(dictionary: ITextureDictionary): TFontDictionaryKind {
  const { textures } = dictionary;

  if (Object.values(EFontSheet).some(name => isNil(findTexture(dictionary, name)))) {
    return EFontDictionaryKind.NOT_FONTS;
  }

  const isStock = textures.length === STOCK_FONT_SHEETS.length
    && textures.every((texture, index) => texture.name === STOCK_FONT_SHEETS[index] && isStockSheet(texture));

  return isStock ? EFontDictionaryKind.STOCK : EFontDictionaryKind.MODIFIED;
}
