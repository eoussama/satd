import type { TNullable, TResult } from "@eoussama/core";
import type { AssetError, ITexture, ITextureDictionary } from "@satd/assets";

import type { IDecodedTexture, IGameCache, IGameFolder, ILoadedDictionary } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { findTexture, parseTextureDictionary } from "@satd/assets";

import { EMPTY_GAME_CACHE } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { loadGameFile } from "./file.helper.ts";
import { toPathKey } from "./path.helper.ts";



/**
 * @description
 * Find the texture of a dictionary that keeps the game from reading it, if one does.
 * The game makes a texture that is not flagged as compressed from its raster format, and refuses one whose
 * raster format it makes no texture of, or whose Direct3D format is not the one that goes with it.
 * The parser names no layout for such a texture. Tools do write them: compressed data in a header that lacks the flag.
 * A compressed texture with no layout is another matter. The game hands its data to the graphics card
 * under the format its header names, and reads the dictionary when the card has that format.
 * See "Chunks" and "Direct3D format" in docs/assets.md.
 *
 * @param dictionary - The dictionary to look in
 * @returns The first texture the game refuses, or null if it refuses none
 */
function findRefusedTexture(dictionary: ITextureDictionary): TNullable<ITexture> {
  return dictionary.textures.find(texture => !texture.isCompressed && isNil(texture.format)) ?? null;
}

/**
 * @description
 * Read a texture dictionary of the game. Its file is read once, and so are its headers: a dictionary that was read
 * before is taken from what was read. No pixel is decoded.
 * Like the game, it takes a dictionary whole or not at all: a file with one texture the game cannot read
 * gives a problem and no dictionary, whether the texture is cut short or in a format the game refuses.
 * No sprite of such a library shows in the game, whichever texture it names.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param path - The place of the dictionary in the game's folder
 * @param cache - What was read of the game before, nothing when left out
 * @returns The dictionary, what has been read of the game, and what kept the dictionary from being read if anything did
 */
export async function loadDictionary(folder: TNullable<IGameFolder>, path: string, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedDictionary> {
  const place = toPathKey(path);
  const kept = cache.dictionaries.get(place);

  if (!isNil(kept)) {
    return { dictionary: kept, cache, problems: [] };
  }

  const loaded = await loadGameFile(folder, path, cache);

  if (isNil(loaded.file)) {
    return { dictionary: null, cache: loaded.cache, problems: loaded.problems };
  }

  const [error, dictionary] = parseTextureDictionary(loaded.file.bytes);

  if (error !== null) {
    const message = `${path} is not a texture dictionary the game reads. ${error.message}.`;

    return { dictionary: null, cache: loaded.cache, problems: [{ code: EGameProblemCode.INVALID_DICTIONARY, path, message }] };
  }

  const refused = findRefusedTexture(dictionary);

  if (!isNil(refused)) {
    const message = `${path} is not a texture dictionary the game reads. Its texture "${refused.name}" is not flagged as compressed, and its header names no layout the game makes such a texture in. The game gives up a whole dictionary for one texture.`;

    return { dictionary: null, cache: loaded.cache, problems: [{ code: EGameProblemCode.INVALID_DICTIONARY, path, message }] };
  }

  return { dictionary, cache: { ...loaded.cache, dictionaries: new Map(loaded.cache.dictionaries).set(place, dictionary) }, problems: [] };
}

/**
 * @description
 * Find a texture of a dictionary of the game by its name, the way the game does, and decode it.
 * The game finds a texture without regard to the case of the letters a to z, and takes the last of a name.
 * A dictionary that has no such texture gives a problem and nothing, and so does a texture that cannot be decoded.
 *
 * @param dictionary - The dictionary
 * @param path - The place of the dictionary in the game's folder, which a problem names
 * @param name - The name of the texture, as the file writes it, in any case
 * @param decode - What decodes the texture
 * @returns What the texture was decoded to, or what kept it from being decoded
 */
export function decodeNamedTexture<T>(dictionary: ITextureDictionary, path: string, name: string, decode: (texture: ITexture) => TResult<AssetError, T>): IDecodedTexture<T> {
  const texture = findTexture(dictionary, name);

  if (isNil(texture)) {
    return { value: null, problems: [{ code: EGameProblemCode.MISSING_TEXTURE, path, message: `${path} has no texture named ${name}.` }] };
  }

  const [error, value] = decode(texture);

  return error === null
    ? { value, problems: [] }
    : { value: null, problems: [{ code: EGameProblemCode.INVALID_TEXTURE, path, message: `${path}: ${error.message}.` }] };
}
