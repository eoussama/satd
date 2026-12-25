import type { ITexture } from "../types/index.ts";

import { PIXEL_FORMAT_MASK } from "../consts/index.ts";
import { EPixelFormat } from "../enums/index.ts";



/**
 * @description
 * The pixel formats the game takes to hold alpha. It takes every other to hold none.
 */
const ALPHA_PIXEL_FORMATS: ReadonlyArray<number> = [EPixelFormat.RGBA_1555, EPixelFormat.RGBA_4444, EPixelFormat.RGBA_8888];

/**
 * @description
 * Check if the game takes a texture to have alpha once it has loaded it, which is not always what its header says.
 * The game keeps the flag of the header for a compressed texture alone. Any other it makes anew from its raster format,
 * and takes the flag from the pixel format that names: 1555, 4444 and 8888 have alpha and the others have none,
 * with a palette or without one. So a texture of 8888 has alpha to the game whatever its header says,
 * and one of 888 has none.
 * A texture whose raster format names no pixel format is the exception: the game takes its flag from its Direct3D format.
 * It has no layout here, so there is no picture of it to blend, and it is told to have none.
 * It is the flag the game goes by when it draws: a texture that has it is always blended over what lies behind it.
 *
 * @param texture - The texture to check
 * @returns True if the game flags the texture as having alpha, false otherwise
 */
export function isAlphaTexture(texture: ITexture): boolean {
  return texture.isCompressed
    ? texture.hasAlpha
    : ALPHA_PIXEL_FORMATS.includes(texture.rasterFormat & PIXEL_FORMAT_MASK);
}
