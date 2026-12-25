import type { TNullable, TResult } from "@eoussama/core";
import type { AssetError, ITexture } from "@satd/assets";
import type { ISpritePicture } from "@satd/raster";

import type { IGameCache, IGameFolder, ILoadedLibrary, ILoadedPicture } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { decodeTexture, isAlphaTexture } from "@satd/assets";
import { decodeText, encodeText } from "@satd/fonts";

import { EMPTY_GAME_CACHE } from "../consts/index.ts";
import { decodeNamedTexture, loadDictionary } from "./dictionary.helper.ts";
import { locateLibrary } from "./library.helper.ts";
import { toPathKey } from "./path.helper.ts";



/**
 * @description
 * Give the form of the name of a texture that two names are compared in, which is the game's own:
 * the letters a to z in capitals, and every other character as it is
 *
 * @param name - The name of the texture
 * @returns The name, with no letter from a to z in small
 */
function toTextureKey(name: string): string {
  return name.replace(/[a-z]+/g, letters => letters.toUpperCase());
}

/**
 * @description
 * Decode a texture at full size to the picture a paint reads for a sprite.
 * Whether it has alpha is what the game makes of it as it loads it, which is not always what its header says.
 *
 * @param texture - The texture to decode
 * @returns The picture, or an error if the texture cannot be decoded
 */
function toSpritePicture(texture: ITexture): TResult<AssetError, ISpritePicture> {
  const [error, image] = decodeTexture(texture);

  return error === null ? [null, { ...image, hasAlpha: isAlphaTexture(texture) }] : [error, null];
}

/**
 * @description
 * Read a texture of a dictionary of the game as a picture: its largest level, decoded to red, green, blue and alpha.
 * A texture that was decoded before is not decoded again, and its file is not read again: the same picture comes back.
 * The game finds a texture without regard to the case of the letters a to z, and takes the last of a name.
 * Whatever keeps the picture from being read gives a problem and no picture.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param path - The place of the dictionary in the game's folder
 * @param texture - The name of the texture, as the file writes it, in any case
 * @param cache - What was read of the game before, nothing when left out
 * @returns The picture, what has been read of the game, and what kept the picture from being read if anything did
 */
export async function loadPicture(folder: TNullable<IGameFolder>, path: string, texture: string, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedPicture> {
  const place = toPathKey(path);
  const key = toTextureKey(texture);
  const kept = cache.pictures.get(place)?.get(key);

  if (!isNil(kept)) {
    return { picture: kept, cache, problems: [] };
  }

  const loaded = await loadDictionary(folder, path, cache);

  if (isNil(loaded.dictionary)) {
    return { picture: null, cache: loaded.cache, problems: loaded.problems };
  }

  const { value, problems } = decodeNamedTexture(loaded.dictionary, path, texture, toSpritePicture);

  if (isNil(value)) {
    return { picture: null, cache: loaded.cache, problems };
  }

  const pictures = new Map(loaded.cache.pictures).set(place, new Map(loaded.cache.pictures.get(place)).set(key, value));

  return { picture: value, cache: { ...loaded.cache, pictures }, problems: [] };
}

/**
 * @description
 * Read the texture a sprite names: the texture of that name in the file the client reads the library from.
 * The name of the texture is taken as a TextDraw holds it and looked up by the bytes the game receives for it.
 * It is for one sprite at a time: the one a TextDraw draws, or the one a user looks at before picking it.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param library - The library, which is what the sprite writes before its colon
 * @param texture - The texture, which is what the sprite writes after its colon
 * @param cache - What was read of the game before, nothing when left out
 * @returns The picture, what has been read of the game, and what kept the picture from being read if anything did
 */
export async function loadSprite(folder: TNullable<IGameFolder>, library: string, texture: string, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedPicture> {
  const place = await locateLibrary(folder, library, cache);

  return loadPicture(folder, place.path, String.fromCharCode(...encodeText(texture).bytes), place.cache);
}

/**
 * @description
 * Read what a sprite library holds, for a user to pick a texture from: the name and the size of each texture.
 * Nothing is decoded. A library can hold hundreds of thousands of pixels, and a texture is decoded when it is first shown.
 * Of textures that share a name, only the last is listed, since it is the one the game finds.
 * A name is given as a TextDraw would hold it, so it can be written after the colon of a sprite as it is.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param library - The library, which is what a sprite writes before its colon
 * @param cache - What was read of the game before, nothing when left out
 * @returns The file of the library and its textures, what has been read of the game,
 * and what kept the library from being read if anything did
 */
export async function loadLibrary(folder: TNullable<IGameFolder>, library: string, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedLibrary> {
  const place = await locateLibrary(folder, library, cache);
  const { path } = place;
  const { dictionary, cache: read, problems } = await loadDictionary(folder, path, place.cache);
  const textures = dictionary?.textures ?? [];
  const found = new Map(textures.map(texture => [toTextureKey(texture.name), texture]));

  return {
    path,
    textures: textures.filter(texture => found.get(toTextureKey(texture.name)) === texture).map(texture => ({
      name: decodeText(Array.from(texture.name, character => character.charCodeAt(0))),
      width: texture.width,
      height: texture.height,
      hasAlpha: isAlphaTexture(texture),
    })),
    cache: read,
    problems,
  };
}
