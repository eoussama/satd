import type { IGameCache, IGameFolder, IGameLoad, IGameProblem, IRefreshedGame, ISourceFile, IStoredGame } from "../types/index.ts";

import { isNil, isObject } from "@eoussama/core";

import { EMPTY_GAME_CACHE, FONT_SHEETS_PATH, GAME_STORE_VERSION } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { loadGameFile } from "./file.helper.ts";
import { hashBytes } from "./hash.helper.ts";
import { toPathKey } from "./path.helper.ts";



/**
 * @description
 * The place of the dictionary of the font sheets, in the form paths are compared in
 */
const FONT_SHEETS_PLACE = toPathKey(FONT_SHEETS_PATH);

/**
 * @description
 * Give what is worth keeping of what was read of a game, in a form a browser stores as it is: the files alone,
 * as the user's files hold them, under the version of the format.
 * Nothing that was decoded from them is kept. Decoding is fast enough to repeat on every start,
 * and the bytes are what a later version of a reader will want.
 * See "Keeping the files between visits" in docs/assets.md.
 *
 * @param cache - What was read of the game
 * @returns What to store
 */
export function storeGameCache(cache: IGameCache): IStoredGame {
  return { version: GAME_STORE_VERSION, files: Array.from(cache.files.values()) };
}

/**
 * @description
 * Check if a value has the shape of a file that was kept
 *
 * @param value - The value to check
 * @returns True if it has a place, a size, a hash and bytes, false otherwise
 */
function isSourceFile(value: unknown): value is ISourceFile {
  return isObject(value) && typeof value.path === "string" && typeof value.size === "number" && typeof value.hash === "string" && value.bytes instanceof Uint8Array;
}

/**
 * @description
 * Read back what was kept of a game, with no folder: what a later visit starts from in place of nothing.
 * What comes out of a browser's storage is not trusted. Something of another version of the format gives a problem
 * and nothing, and so does something that does not have the shape of what is stored.
 * Each file is checked against its own size and hash: one that was damaged gives a problem and is left out,
 * and the others are read back all the same. It never throws.
 *
 * @param value - What was stored, as it comes back
 * @returns What was read of the game on an earlier visit, and what could not be read back
 */
export function restoreGameCache(value: unknown): IGameLoad {
  if (!isObject(value) || typeof value.version !== "number") {
    return { cache: EMPTY_GAME_CACHE, problems: [{ code: EGameProblemCode.DAMAGED_STORE, path: null, message: "What was kept of the game is not what the editor stores." }] };
  }

  if (value.version !== GAME_STORE_VERSION) {
    const message = `What was kept of the game is in version ${value.version} of the format, and this editor reads version ${GAME_STORE_VERSION}.`;

    return { cache: EMPTY_GAME_CACHE, problems: [{ code: EGameProblemCode.UNSUPPORTED_VERSION, path: null, message }] };
  }

  if (!Array.isArray(value.files)) {
    return { cache: EMPTY_GAME_CACHE, problems: [{ code: EGameProblemCode.DAMAGED_STORE, path: null, message: "What was kept of the game holds no list of files." }] };
  }

  const files = new Map<string, ISourceFile>();
  const problems: Array<IGameProblem> = [];

  for (const file of value.files) {
    if (!isSourceFile(file)) {
      problems.push({ code: EGameProblemCode.DAMAGED_STORE, path: null, message: "A file that was kept of the game is not what the editor stores." });
    }
    else if (file.path !== toPathKey(file.path) || file.bytes.length !== file.size || hashBytes(file.bytes) !== file.hash) {
      problems.push({ code: EGameProblemCode.DAMAGED_STORE, path: file.path, message: `${file.path} was damaged while it was kept: it is not the file its place, its size and its hash tell of.` });
    }
    else {
      files.set(file.path, { path: file.path, size: file.size, hash: file.hash, bytes: file.bytes });
    }
  }

  return { cache: { ...EMPTY_GAME_CACHE, files }, problems };
}

/**
 * @description
 * Hold the files that were kept of a game against the game's folder, when the user gives the folder again.
 * Each file that was kept and that the folder has is read, and its hash is compared with the one that was kept.
 * A file the folder holds with other bytes takes the place of the kept one, and whatever was made of the kept
 * one is forgotten, to be made again from the new bytes when it is next needed.
 * A file the folder does not have stays as it was kept, and so does one that cannot be read, which gives a problem.
 *
 * @param cache - What was read of the game before
 * @param folder - The game's folder
 * @returns What has been read of the game, the files that had changed, and the files that could not be read
 */
export async function refreshGameCache(cache: IGameCache, folder: IGameFolder): Promise<IRefreshedGame> {
  const files = new Map(cache.files);
  const dictionaries = new Map(cache.dictionaries);
  const pictures = new Map(cache.pictures);
  const changed: Array<string> = [];
  const problems: Array<IGameProblem> = [];

  for (const [place, kept] of cache.files) {
    const { file, problems: reasons } = folder.files.has(place) ? await loadGameFile(folder, place) : { file: null, problems: [] };

    problems.push(...reasons);

    if (!isNil(file) && file.hash !== kept.hash) {
      files.set(place, file);
      dictionaries.delete(place);
      pictures.delete(place);
      changed.push(place);
    }
  }

  return {
    cache: changed.length === 0 ? cache : { files, dictionaries, sheets: changed.includes(FONT_SHEETS_PLACE) ? new Map() : cache.sheets, pictures },
    changed,
    problems,
  };
}
