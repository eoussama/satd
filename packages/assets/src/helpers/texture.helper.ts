import type { TResult } from "@eoussama/core";

import type { TTextureFormat } from "../enums/index.ts";
import type { IImage, IMipLevel, ITexture } from "../types/index.ts";

import { isNil, tryCatchSync } from "@eoussama/core";

import { EAssetErrorCode, ETextureFormat } from "../enums/index.ts";
import { AssetError } from "../errors/index.ts";
import { decodeDxt1, decodeDxt3, decodeDxt5, unpremultiply } from "./dxt.helper.ts";
import { fillLevel } from "./level.helper.ts";
import { decode555, decode565, decode888, decode1555, decode4444, decode8888, decodeLuminance8, decodePalette8 } from "./pixel.helper.ts";



/**
 * @description
 * What each layout stores a level in: squares of pixels, 4 on a side in the compressed layouts and single pixels
 * in the others, and how many bytes one square takes
 */
const UNITS: Readonly<Record<TTextureFormat, readonly [side: number, size: number]>> = {
  [ETextureFormat.DXT1]: [4, 8],
  [ETextureFormat.DXT2]: [4, 16],
  [ETextureFormat.DXT3]: [4, 16],
  [ETextureFormat.DXT4]: [4, 16],
  [ETextureFormat.DXT5]: [4, 16],
  [ETextureFormat.RGBA_8888]: [1, 4],
  [ETextureFormat.RGB_888]: [1, 4],
  [ETextureFormat.RGB_565]: [1, 2],
  [ETextureFormat.RGB_555]: [1, 2],
  [ETextureFormat.RGBA_1555]: [1, 2],
  [ETextureFormat.RGBA_4444]: [1, 2],
  [ETextureFormat.LUMINANCE_8]: [1, 1],
  [ETextureFormat.PALETTE_8]: [1, 1],
};

/**
 * @description
 * Tell how many bytes a level takes in the layout of its texture
 *
 * @param format - The layout the texture is in, or null when its header names none that is decoded
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @returns The length of the level in bytes, 0 when the layout is not known
 */
function getLevelLength(format: ITexture["format"], width: number, height: number): number {
  if (isNil(format)) {
    return 0;
  }

  const [side, size] = UNITS[format];

  return Math.ceil(width / side) * Math.ceil(height / side) * size;
}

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
 * The colors of a palette keep their alpha, whether the palette is 8888 or 888 and whatever the header flags:
 * the game hands the palette to the graphics card as the file has it, and a card that takes an 8888 palette draws
 * the alpha of any palette. Whether the game always blends the texture is another matter, which isAlphaTexture tells.
 *
 * @param texture - The texture the level is of
 * @param level - The level to decode
 * @returns The pixels of the level, or an error if the texture has no layout that is decoded here or the level cannot be decoded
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
      return decodePalette8(data, texture.palette ?? new Uint8Array(0), width, height, true);

    default:
      return [new AssetError(EAssetErrorCode.UNSUPPORTED_FORMAT, `Its header names no layout that is decoded here: raster format 0x${texture.rasterFormat.toString(16)}, Direct3D format 0x${texture.d3dFormat.toString(16)}, ${texture.isCompressed ? "" : "not "}flagged as compressed`), null];
  }
}

/**
 * @description
 * Decode a level of a texture to red, green, blue and alpha, as the game shows it.
 * The game makes a texture of the size the header gives, then reads each level into it: as many bytes as the file
 * says the level has. What the file does not hold is left as the texture was. So a texture whose file holds no level
 * at all is one the game takes and shows, and so is a level that is shorter than its layout takes. Neither is an
 * error here: every byte the file lacks is taken as zero. A level of zeros is black, without alpha in the layouts
 * whose every pixel has an alpha of its own (DXT3, DXT5, 8888, 4444 and 1555), opaque in the others, DXT1 among them,
 * and the first color of the palette where there is one.
 * That is what a texture shows that nothing was written into. Direct3D does not say what a new texture holds, and
 * the game can hand out again a texture it let go of, with the picture that one had: what shows then cannot be
 * told from the file.
 * The level at full size can therefore always be decoded when the layout is known. Any other level the texture
 * does not have is an error, and so is one whose pixels there is no memory for.
 * What follows the bytes a level takes is ignored.
 * Nothing is decoded before this is asked, and nothing is kept: asking twice decodes twice.
 *
 * @param texture - The texture to decode
 * @param level - Which of its levels to decode, 0 for full size, which is what it is when left out
 * @returns The image, or an error that names the texture and says why the level cannot be decoded
 */
export function decodeTexture(texture: ITexture, level: number = 0): TResult<AssetError, IImage> {
  const blank: IMipLevel = { width: texture.width, height: texture.height, data: new Uint8Array(0) };
  const mip = texture.levels[level] ?? (level === 0 ? blank : null);

  if (isNil(mip)) {
    return [new AssetError(EAssetErrorCode.MISSING_LEVEL, `Texture "${texture.name}" has ${texture.levels.length} levels, and level ${level} was asked for`), null];
  }

  // The size comes from the header alone, which can ask for more memory than there is.
  const [failure, result] = tryCatchSync(() => {
    const data = fillLevel(mip.data, mip.width, mip.height, getLevelLength(texture.format, mip.width, mip.height));

    return decodeLevel(texture, { ...mip, data });
  });
  const [error, pixels] = result ?? [new AssetError(EAssetErrorCode.OUT_OF_MEMORY, `There is not the memory for its ${mip.width} by ${mip.height} pixels: ${failure?.message}`), null];

  return error === null
    ? [null, { width: mip.width, height: mip.height, pixels }]
    : [new AssetError(error.code, `Level ${level} of texture "${texture.name}" cannot be decoded. ${error.message}`), null];
}
