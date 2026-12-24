import type { TResult } from "@eoussama/core";

import type { AssetError } from "../errors/index.ts";
import type { IAlphaMap, ITexture } from "../types/index.ts";

import { decodeTexture } from "./texture.helper.ts";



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
