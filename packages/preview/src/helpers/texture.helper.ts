import type { TNullable, TResult } from "@eoussama/core";
import type { AssetError, IImage, ITexture, ITextureDictionary } from "@satd/assets";
import type { IColorChannels } from "@satd/model";

import type { IModelTexture } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { decodeTexture, EAddressMode, EFilterMode, EPixelFormat, PIXEL_FORMAT_MASK } from "@satd/assets";
import { BYTES_PER_PIXEL, CHANNEL_MAX, filterTexels, getNearestTexel, getTexelPosition } from "@satd/raster";

import { toNameKey } from "./table.helper.ts";



/**
 * @description
 * The pixel formats that hold alpha. The game takes a texture that is not compressed to have alpha when it is in one of them.
 */
const ALPHA_FORMATS: ReadonlySet<number> = new Set([EPixelFormat.RGBA_1555, EPixelFormat.RGBA_4444, EPixelFormat.RGBA_8888]);

/**
 * @description
 * How the graphics card reads a texture for one of the filter modes
 */
interface IFilter {

  /**
   * @description
   * Whether a level is read between its four nearest texels, or from the nearest one alone
   */
  readonly isLinear: boolean;

  /**
   * @description
   * Whether the smaller copies of the texture are read
   */
  readonly usesLevels: boolean;

  /**
   * @description
   * Whether the two levels around the size that fits are blended, or the nearest of them is read alone
   */
  readonly blendsLevels: boolean;
}

/**
 * @description
 * The filter of a texture whose mode is none the engine knows: the nearest texel of the full size
 */
const NEAREST_FILTER: IFilter = { isLinear: false, usesLevels: false, blendsLevels: false };

/**
 * @description
 * How each filter mode is read, as the engine hands it to Direct3D. The game changes two modes as it loads
 * a dictionary: nearest becomes linear, and nearest with the nearest level becomes linear with the nearest level.
 * See "Textures" in docs/models.md.
 */
const FILTERS: ReadonlyMap<number, IFilter> = new Map([
  [EFilterMode.NEAREST, { isLinear: true, usesLevels: false, blendsLevels: false }],
  [EFilterMode.LINEAR, { isLinear: true, usesLevels: false, blendsLevels: false }],
  [EFilterMode.MIP_NEAREST, { isLinear: true, usesLevels: true, blendsLevels: false }],
  [EFilterMode.MIP_LINEAR, { isLinear: true, usesLevels: true, blendsLevels: false }],
  [EFilterMode.LINEAR_MIP_NEAREST, { isLinear: false, usesLevels: true, blendsLevels: true }],
  [EFilterMode.LINEAR_MIP_LINEAR, { isLinear: true, usesLevels: true, blendsLevels: true }],
]);

/**
 * @description
 * What a texture that cannot be read gives: opaque white, which is what Direct3D reads where no texture is set.
 * Whatever is drawn with it comes out in the color of its vertices alone.
 */
const WHITE: IColorChannels = { red: CHANNEL_MAX, green: CHANNEL_MAX, blue: CHANNEL_MAX, alpha: CHANNEL_MAX };

/**
 * @description
 * Tell whether the game takes a texture to have alpha, which it decides as it loads the texture:
 * by the flag in its header when it is compressed, and by its pixel format otherwise.
 * See "Blending of a sprite that follows a box" in docs/rendering/sampling.md.
 *
 * @param texture - The texture, as its dictionary holds it
 * @returns True if the game blends what is drawn with the texture, false otherwise
 */
export function hasTextureAlpha(texture: ITexture): boolean {
  return texture.isCompressed ? texture.hasAlpha : ALPHA_FORMATS.has(texture.rasterFormat & PIXEL_FORMAT_MASK);
}

/**
 * @description
 * Decode a texture of a dictionary for a model: every level it holds, with what its header says of how it is read.
 * A level that cannot be decoded ends the list, as long as the full size was decoded.
 *
 * @param texture - The texture, as its dictionary holds it
 * @returns The texture as a model is drawn with it, or the error that says why its full size cannot be decoded
 */
export function toModelTexture(texture: ITexture): TResult<AssetError, IModelTexture> {
  const [error, first] = decodeTexture(texture);

  if (error !== null) {
    return [error, null];
  }

  const levels = [first];

  for (let level = 1; level < texture.levels.length; level++) {
    const [, image] = decodeTexture(texture, level);

    if (isNil(image)) {
      break;
    }

    levels.push(image);
  }

  return [null, { name: texture.name, filterMode: texture.filterMode, addressU: texture.addressU, addressV: texture.addressV, hasAlpha: hasTextureAlpha(texture), levels }];
}

/**
 * @description
 * Decode every texture of a dictionary for a model. A texture that cannot be decoded is left out:
 * a material that names it is then drawn without a texture, as for a texture the dictionary does not have.
 *
 * @param dictionary - The dictionary
 * @returns Its textures as a model is drawn with them, in the order of the file
 */
export function toModelTextures(dictionary: ITextureDictionary): ReadonlyArray<IModelTexture> {
  return dictionary.textures.flatMap((texture) => {
    const [, decoded] = toModelTexture(texture);

    return isNil(decoded) ? [] : [decoded];
  });
}

/**
 * @description
 * Find the texture a material names, the way the game does while it reads a model file:
 * in the first of the model's dictionaries that has one of that name, without regard to the case of the letters
 * a to z. When a dictionary holds several textures of one name, the one that comes last in it is found.
 * A texture that is in none of them is no error: the material is drawn with its color and the light alone.
 * See "The textures of a model" in docs/models.md.
 *
 * @param dictionaries - The textures of the model's dictionaries, in the order the game looks in them
 * @param name - The name the material gives
 * @returns The texture, or null when no dictionary has it
 */
export function findModelTexture(dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>, name: string): TNullable<IModelTexture> {
  const key = toNameKey(name);

  for (const dictionary of dictionaries) {
    const texture = dictionary.findLast(candidate => toNameKey(candidate.name) === key);

    if (!isNil(texture)) {
      return texture;
    }
  }

  return null;
}

/**
 * @description
 * Find the texel that is read for a number that may lie past either edge of a level.
 * A mode that is none of the four is read as wrapping, which is what Direct3D starts with.
 *
 * @param index - The number of a texel along an axis, which may be below 0 or past the last
 * @param size - How many texels the level has along that axis
 * @param mode - How the texture is read past its edge along that axis
 * @returns The number of the texel that is read, or -1 where the border color is read in its place
 */
function addressTexel(index: number, size: number, mode: number): number {
  switch (mode) {
    case EAddressMode.CLAMP:
      return Math.min(Math.max(index, 0), size - 1);

    case EAddressMode.BORDER:
      return index >= 0 && index < size ? index : -1;

    case EAddressMode.MIRROR: {
      const turn = ((index % (2 * size)) + 2 * size) % (2 * size);

      return turn < size ? turn : 2 * size - 1 - turn;
    }

    default:
      return ((index % size) + size) % size;
  }
}

/**
 * @description
 * Find where a texel of a level starts among its bytes
 *
 * @param level - The level
 * @param column - The column of the texel, or -1 for the border
 * @param row - The row of the texel, or -1 for the border
 * @returns Where the texel starts, in bytes, or -1 for the border
 */
function toOffset(level: IImage, column: number, row: number): number {
  return column < 0 || row < 0 ? -1 : (row * level.width + column) * BYTES_PER_PIXEL;
}

/**
 * @description
 * Read one channel of one texel of a level. Past an edge that is read as a border, the engine's border color
 * is read: opaque black.
 *
 * @param level - The level
 * @param offset - Where the texel starts, in bytes, or -1 for the border
 * @param channel - Which byte of the texel the channel is
 * @returns The channel, from 0 to 255
 */
function readTexel(level: IImage, offset: number, channel: number): number {
  if (offset < 0) {
    return channel === BYTES_PER_PIXEL - 1 ? CHANNEL_MAX : 0;
  }

  return level.pixels[offset + channel] ?? 0;
}

/**
 * @description
 * Read a level of a texture at a texture coordinate
 *
 * @param texture - The texture
 * @param level - The level to read
 * @param u - The coordinate across the texture, from 0 at its left edge to 1 at its right one
 * @param v - The coordinate down the texture, from 0 at its top edge to 1 at its bottom one
 * @param isLinear - Whether the level is read between its four nearest texels, or from the nearest one alone
 * @returns The four channels at that place, which are not rounded
 */
function sampleLevel(texture: IModelTexture, level: IImage, u: number, v: number, isLinear: boolean): IColorChannels {
  const { width, height } = level;

  if (!isLinear) {
    const offset = toOffset(level, addressTexel(getNearestTexel(u, width), width, texture.addressU), addressTexel(getNearestTexel(v, height), height, texture.addressV));

    return { red: readTexel(level, offset, 0), green: readTexel(level, offset, 1), blue: readTexel(level, offset, 2), alpha: readTexel(level, offset, 3) };
  }

  const across = getTexelPosition(u, width);
  const down = getTexelPosition(v, height);
  const left = addressTexel(Math.floor(across), width, texture.addressU);
  const right = addressTexel(Math.floor(across) + 1, width, texture.addressU);
  const top = addressTexel(Math.floor(down), height, texture.addressV);
  const bottom = addressTexel(Math.floor(down) + 1, height, texture.addressV);
  const topLeft = toOffset(level, left, top);
  const topRight = toOffset(level, right, top);
  const bottomLeft = toOffset(level, left, bottom);
  const bottomRight = toOffset(level, right, bottom);
  const read = (channel: number): number => filterTexels(
    readTexel(level, topLeft, channel),
    readTexel(level, topRight, channel),
    readTexel(level, bottomLeft, channel),
    readTexel(level, bottomRight, channel),
    across - Math.floor(across),
    down - Math.floor(down),
  );

  return { red: read(0), green: read(1), blue: read(2), alpha: read(3) };
}

/**
 * @description
 * Tell whether a texture is read from its smaller copies: its filter mode asks for them, and it holds some
 *
 * @param texture - The texture
 * @returns True if how much the texture is shrunk decides what is read of it, false otherwise
 */
export function usesTextureLevels(texture: IModelTexture): boolean {
  return texture.levels.length > 1 && (FILTERS.get(texture.filterMode) ?? NEAREST_FILTER).usesLevels;
}

/**
 * @description
 * Read a texture at a texture coordinate, by the filter and the addressing the texture carries.
 * A coordinate is used as it is: u runs across the texture and v down it, from the top left texel.
 * The center of a texel lies half a texel in, as for the painting of a display list, and a level is read between
 * its texels with whole weights: a graphics card keeps only a few bits of each, and how many depends on the card.
 * Which smaller copy is read goes by how many texels of the full size one pixel covers: the level whose texels
 * are nearest to that size, or the two around it blended. A graphics card works that number out in its own way,
 * so the choice near the middle between two levels can differ from a given card's.
 * A texture with no level, or one that cannot be read at that place, gives opaque white.
 * See "Textures" in docs/models.md.
 *
 * @param texture - The texture
 * @param u - The coordinate across the texture
 * @param v - The coordinate down the texture
 * @param footprint - How many texels of the full size the pixel that is drawn covers along its longer side.
 * It counts only for a texture that is read from its smaller copies.
 * @returns The red, the green, the blue and the alpha at that place, from 0 to 255, which are not rounded
 */
export function sampleTexture(texture: IModelTexture, u: number, v: number, footprint: number): IColorChannels {
  const filter = FILTERS.get(texture.filterMode) ?? NEAREST_FILTER;
  const last = texture.levels.length - 1;
  const depth = usesTextureLevels(texture) && footprint > 1 ? Math.min(Math.fround(Math.log2(footprint)), last) : 0;
  const level = filter.blendsLevels ? Math.floor(depth) : Math.floor(depth + 0.5);
  const first = texture.levels[level];
  const second = texture.levels[Math.min(level + 1, last)];

  if (isNil(first) || isNil(second) || !Number.isFinite(u) || !Number.isFinite(v)) {
    return WHITE;
  }

  const near = sampleLevel(texture, first, u, v, filter.isLinear);
  const share = filter.blendsLevels ? depth - level : 0;

  if (share === 0) {
    return near;
  }

  const far = sampleLevel(texture, second, u, v, filter.isLinear);

  return {
    red: near.red + (far.red - near.red) * share,
    green: near.green + (far.green - near.green) * share,
    blue: near.blue + (far.blue - near.blue) * share,
    alpha: near.alpha + (far.alpha - near.alpha) * share,
  };
}
