import type { TTextureAddress } from "../enums/index.ts";

import { TEXEL_CENTER } from "../consts/index.ts";
import { ETextureAddress } from "../enums/index.ts";



/**
 * @description
 * Find where a texture coordinate falls among the texels of a texture, counted from the center of the first one.
 * A whole result is the center of a texel, and anything else lies between two of them:
 * the whole part is the texel before it, and the fraction is how far it is toward the next.
 *
 * @param coordinate - The texture coordinate, from 0 at one edge of the texture to 1 at the other
 * @param size - How many texels the texture has along that axis
 * @returns The place among the texels, which is -0.5 at the edge of the texture
 */
export function getTexelPosition(coordinate: number, size: number): number {
  return coordinate * size - TEXEL_CENTER;
}

/**
 * @description
 * Find the texel a texture coordinate falls in, which is the one whose center lies nearest to it.
 * It is the only texel the nearest filter reads. The game sets that filter in the pass it runs after its screen fade,
 * and it is still set when the picture of a button is drawn before any glyph of the text that is emptied then.
 *
 * @param coordinate - The texture coordinate, from 0 at one edge of the texture to 1 at the other
 * @param size - How many texels the texture has along that axis
 * @returns The number of the texel, which may lie past either edge of the texture
 */
export function getNearestTexel(coordinate: number, size: number): number {
  return Math.floor(coordinate * size);
}

/**
 * @description
 * Find the texel that is read for a number that may lie past either edge of the texture.
 * See "The edge of a texture" in docs/rendering/sampling.md.
 *
 * @param index - The number of a texel along an axis, which may be below 0 or past the last
 * @param size - How many texels the texture has along that axis
 * @param address - How the texture is read past its own edge
 * @returns The number of the texel that is read, from 0 to the last
 */
export function addressTexel(index: number, size: number, address: TTextureAddress): number {
  if (address === ETextureAddress.WRAP) {
    return ((index % size) + size) % size;
  }

  return Math.min(Math.max(index, 0), size - 1);
}

/**
 * @description
 * Read a texture between four texels with the linear filter, which the game sets for glyphs and the client for sprites.
 * Each texel weighs by how near the place that is read lies to its center, across and down.
 * A graphics card keeps only a few bits of each weight, and how many depends on the card. Here they are kept whole.
 * No smaller copy of the texture is ever read: the filter the game sets is the one without mipmaps.
 * See "Glyphs" and "Sprites and previews" in docs/rendering/sampling.md.
 *
 * @param topLeft - A channel of the texel up and to the left of the place that is read
 * @param topRight - The same channel of the texel up and to the right
 * @param bottomLeft - The same channel of the texel down and to the left
 * @param bottomRight - The same channel of the texel down and to the right
 * @param across - How far the place lies from the centers of the left texels toward those of the right ones, from 0 to 1
 * @param down - How far the place lies from the centers of the top texels toward those of the bottom ones, from 0 to 1
 * @returns The channel at that place, which is not rounded
 */
export function filterTexels(topLeft: number, topRight: number, bottomLeft: number, bottomRight: number, across: number, down: number): number {
  const top = topLeft + (topRight - topLeft) * across;
  const bottom = bottomLeft + (bottomRight - bottomLeft) * across;

  return top + (bottom - top) * down;
}
