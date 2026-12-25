import type { TResult } from "@eoussama/core";

import type { IImage, IMipLevel, ITexture } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { EAssetErrorCode, ETextureFormat } from "../enums/index.ts";
import { AssetError } from "../errors/index.ts";
import { isAlphaTexture } from "./alpha.helper.ts";
import { decodeDxt1, decodeDxt3, decodeDxt5, unpremultiply } from "./dxt.helper.ts";
import { decode555, decode565, decode888, decode1555, decode4444, decode8888, decodeLuminance8, decodePalette8 } from "./pixel.helper.ts";



/**
 * @description
 * Give back plain color to what a decoder returned, if it returned pixels
 *
 * @param result - The pixels a decoder returned, whose color was multiplied by their alpha, or its error
 * @returns The pixels with plain color, or the same error
 */
function toPlain(result: TResult<AssetError, Uint8Array<ArrayBuffer>>): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  const [error, pixels] = result;

  return error === null ? [null, unpremultiply(pixels)] : [error, null];
}

/**
 * @description
 * Decode a level of a texture with the decoder of the layout it is in.
 * The alpha of the colors of a palette counts when the game takes the texture to have alpha, which it tells
 * by the pixel format of the palette and not by the flag of the header: 8888 has alpha and 888 has none.
 *
 * @param texture - The texture the level is of
 * @param level - The level to decode
 * @returns The pixels of the level, or an error if the layout is one the game does not read or the level cannot be decoded
 */
function decodeLevel(texture: ITexture, level: IMipLevel): TResult<AssetError, Uint8Array<ArrayBuffer>> {
  const { data, width, height } = level;

  switch (texture.format) {
    case ETextureFormat.DXT1:
      return decodeDxt1(data, width, height);

    case ETextureFormat.DXT2:
      return toPlain(decodeDxt3(data, width, height));

    case ETextureFormat.DXT3:
      return decodeDxt3(data, width, height);

    case ETextureFormat.DXT4:
      return toPlain(decodeDxt5(data, width, height));

    case ETextureFormat.DXT5:
      return decodeDxt5(data, width, height);

    case ETextureFormat.RGBA_8888:
      return decode8888(data, width, height);

    case ETextureFormat.RGB_888:
      return decode888(data, width, height);

    case ETextureFormat.RGB_565:
      return decode565(data, width, height);

    case ETextureFormat.RGB_555:
      return decode555(data, width, height);

    case ETextureFormat.RGBA_1555:
      return decode1555(data, width, height);

    case ETextureFormat.RGBA_4444:
      return decode4444(data, width, height);

    case ETextureFormat.LUMINANCE_8:
      return decodeLuminance8(data, width, height);

    case ETextureFormat.PALETTE_8:
      return decodePalette8(data, texture.palette ?? new Uint8Array(0), width, height, isAlphaTexture(texture));

    default:
      return [new AssetError(EAssetErrorCode.UNSUPPORTED_FORMAT, `Its header names no layout the game reads: raster format 0x${texture.rasterFormat.toString(16)}, Direct3D format 0x${texture.d3dFormat.toString(16)}, ${texture.isCompressed ? "" : "not "}flagged as compressed`), null];
  }
}

/**
 * @description
 * Decode a level of a texture to red, green, blue and alpha.
 * Nothing is decoded before this is asked, and nothing is kept: asking twice decodes twice.
 *
 * @param texture - The texture to decode
 * @param level - Which of its levels to decode, 0 for full size, which is what it is when left out
 * @returns The image, or an error that names the texture and says why the level cannot be decoded
 */
export function decodeTexture(texture: ITexture, level: number = 0): TResult<AssetError, IImage> {
  const mip = texture.levels[level];

  if (isNil(mip)) {
    return [new AssetError(EAssetErrorCode.MISSING_LEVEL, `Texture "${texture.name}" has ${texture.levels.length} levels, and level ${level} was asked for`), null];
  }

  const [error, pixels] = decodeLevel(texture, mip);

  return error === null
    ? [null, { width: mip.width, height: mip.height, pixels }]
    : [new AssetError(error.code, `Level ${level} of texture "${texture.name}" cannot be decoded. ${error.message}`), null];
}
