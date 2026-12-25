import type { TNullable } from "@eoussama/core";

import type { IGameCache, IGameFolder, ILibraryFile } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { MAX_SPRITE_LIBRARY_LENGTH } from "@satd/model";
import { EArchiveEntryKind } from "@satd/models";

import { EMPTY_GAME_CACHE, GAME_DICTIONARIES, LIBRARY_EXTENSION, LIBRARY_FOLDER, SAMP_LIBRARIES } from "../consts/index.ts";
import { loadArchiveFile } from "./archive.helper.ts";
import { findCustomLibrary, listCustomModels, toCustomPlace } from "./custom.helper.ts";
import { hasGameFile } from "./file.helper.ts";
import { splitPath, toPathKey } from "./path.helper.ts";



/**
 * @description
 * Where the file of a sprite library is
 */
interface ILibraryPlace {

  /**
   * @description
   * The place of the file in the game's folder, or the one it is kept under when it was taken out of an archive
   */
  readonly path: string;

  /**
   * @description
   * What has been read of the game
   */
  readonly cache: IGameCache;
}

/**
 * @description
 * The folder of sprite libraries, in the form paths are compared in, with the slash that parts it from a file
 */
const LIBRARY_PLACE = `${toPathKey(LIBRARY_FOLDER)}/`;

/**
 * @description
 * Check if a place in the game's folder is that of the file of a sprite library:
 * a file right in the folder of libraries, with the extension of a texture dictionary
 *
 * @param place - The place, in the form paths are compared in
 * @returns True if the file lies where the client looks for the file of a library, false otherwise
 */
export function isLibraryPlace(place: string): boolean {
  return place.startsWith(LIBRARY_PLACE) && place.endsWith(LIBRARY_EXTENSION) && !place.slice(LIBRARY_PLACE.length).includes("/");
}

/**
 * @description
 * Give what the name of a library is sorted by: the name in small letters, then the name as it is written,
 * so that two names that differ in their case alone keep one order
 *
 * @param name - The name of the library
 * @returns What to compare with that of another name
 */
function toSortKey(name: string): string {
  return `${name.toLowerCase()}\n${name}`;
}

/**
 * @description
 * Find the file the client takes the textures of a sprite library from, the way the client does.
 * It reads samaps and vehicleprev from the files SA-MP installs, and knows the two by their exact names alone.
 * For any other library it looks for a dictionary the game already has, by the first 10 characters of the name
 * and without regard to the case of the letters a to z: that is how hud, in any case, is the game's own HUD dictionary.
 * It looks for a file last: the one of the library's whole name in the folder of libraries.
 * The dictionary of a custom model is no file of the game: findLibraryPath looks for that as well.
 * Two things the game does are left out, since both depend on which TextDraw a server shows first. Libraries whose
 * names start with the same 10 characters are one dictionary to the game, that of the first it loads. And a library
 * the client found no file for stays known to the game by its name, with no texture.
 * See "How the client finds a library" in docs/assets.md and "How the library is found" in docs/rendering/sprites.md.
 *
 * @param library - The name of the library, as a sprite writes it before its colon
 * @returns The place of the file in the game's folder, as the game writes it
 */
export function getLibraryPath(library: string): string {
  const dictionary = library.slice(0, MAX_SPRITE_LIBRARY_LENGTH).replace(/[A-Z]+/g, letters => letters.toLowerCase());

  return SAMP_LIBRARIES.get(library)
    ?? GAME_DICTIONARIES.get(dictionary)
    ?? `${LIBRARY_FOLDER}/${library}${LIBRARY_EXTENSION}`;
}

/**
 * @description
 * Find the file the textures of a sprite library are taken from, among the custom models that are at hand
 * and then where the client looks for any other library. A client with custom models takes a library of mdl
 * and a number, as in mdl-2000, for the dictionary of that model. With no such model at hand the file of that name
 * in the folder of libraries stands in for it, which a user can put there.
 *
 * @param library - The name of the library, as a sprite writes it before its colon
 * @param cache - What was read of the game, with its custom models
 * @returns The place of the file, as the game writes it, or the one a custom model's dictionary is kept under
 */
export function findLibraryPath(library: string, cache: IGameCache): string {
  const custom = findCustomLibrary(library, cache);

  return isNil(custom) ? getLibraryPath(library) : toCustomPlace(custom, EArchiveEntryKind.DICTIONARY);
}

/**
 * @description
 * Find the file the textures of a sprite library are taken from, in the archives of models too.
 * The game knows the dictionary of every model by its name, so a sprite can name one: that is how a weapon icon,
 * as in colt45:colt45icon, comes from the dictionary of the weapon. In the game it only shows while something
 * uses the model. Here it is found whenever the archives have it, and is taken out and kept as the files of a model are.
 * A file of the folder of libraries goes first. The archives are only looked in for a library that has none there.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param library - The name of the library, as a sprite writes it before its colon
 * @param cache - What was read of the game before
 * @returns The place of the file, which is where the client looks for it if there is none, and what has been read of the game
 */
export async function locateLibrary(folder: TNullable<IGameFolder>, library: string, cache: IGameCache): Promise<ILibraryPlace> {
  const path = findLibraryPath(library, cache);

  if (!isLibraryPlace(toPathKey(path)) || hasGameFile(folder, path, cache)) {
    return { path, cache };
  }

  const loaded = await loadArchiveFile(folder, library.slice(0, MAX_SPRITE_LIBRARY_LENGTH), EArchiveEntryKind.DICTIONARY, cache);

  return { path: loaded.file?.path ?? path, cache: loaded.cache };
}

/**
 * @description
 * List the sprite libraries a game folder has, for a user to pick a sprite from: the dictionaries of the game's own
 * that a sprite can name, the two of SA-MP, and every file of the folder of libraries.
 * Each is listed under the name a sprite reaches it by. A file of the folder of libraries that a sprite cannot reach
 * is left out: one named like a dictionary the game already has, or like one of the two of SA-MP.
 * The list comes from the user's own files, since the game's documentation lists fewer libraries than the game has.
 * The dictionary of each custom model that is at hand is in it too.
 *
 * @param folder - The game's folder
 * @param cache - What was read of the game, for its custom models, nothing when left out
 * @returns The libraries, in the order of their names without regard to case
 */
export function listLibraries(folder: IGameFolder, cache: IGameCache = EMPTY_GAME_CACHE): Array<ILibraryFile> {
  const files = Array.from(folder.files).filter(([place]) => isLibraryPlace(place)).map(([, file]) => file);
  const names = [...GAME_DICTIONARIES.keys(), ...SAMP_LIBRARIES.keys(), ...files.map(file => splitPath(file.path).slice(-1).join("").slice(0, -LIBRARY_EXTENSION.length))];
  const libraries = new Map<string, ILibraryFile>();

  for (const name of names) {
    const place = toPathKey(getLibraryPath(name));
    const file = folder.files.get(place);

    if (!isNil(file) && !libraries.has(place)) {
      libraries.set(place, { name, path: file.path, size: file.size });
    }
  }

  for (const custom of listCustomModels(cache)) {
    const path = toCustomPlace(custom, EArchiveEntryKind.DICTIONARY);

    libraries.set(path, { name: `mdl${custom.model}`, path, size: cache.files.get(path)?.size ?? 0 });
  }

  return Array.from(libraries.values()).sort((first, second) => (toSortKey(first.name) < toSortKey(second.name) ? -1 : 1));
}
