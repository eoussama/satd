import type { TNullable } from "@eoussama/core";

import type { IGameCache, IGameFolder, ILoadedFile, ISourceFile } from "../types/index.ts";

import { isNil, toError, tryCatch } from "@eoussama/core";
import { t } from "@satd/language";

import { EMPTY_GAME_CACHE } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { hashBytes } from "./hash.helper.ts";
import { toPathKey } from "./path.helper.ts";



/**
 * @description
 * Give bytes a buffer that holds nothing else. A browser stores the whole buffer behind the bytes it is given,
 * so bytes that are a part of a longer buffer are copied out of it.
 *
 * @param bytes - The bytes
 * @returns The same bytes if their buffer is theirs alone, a copy of them otherwise
 */
function toOwnBuffer(bytes: Uint8Array): Uint8Array {
  return bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength ? bytes : bytes.slice();
}

/**
 * @description
 * Take bytes for a file of the game, with what tells it from others: its size and the hash of its bytes
 *
 * @param path - The place of the file in the game's folder, in any letter case
 * @param bytes - The bytes of the file
 * @returns The file, with its bytes in a buffer of their own
 */
export function toSourceFile(path: string, bytes: Uint8Array): ISourceFile {
  return { path: toPathKey(path), size: bytes.length, hash: hashBytes(bytes), bytes: toOwnBuffer(bytes) };
}

/**
 * @description
 * Check if a file of the game can be had: it was read before, or the game's folder has it
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param path - The place of the file in the game's folder, in any letter case
 * @param cache - What was read of the game before
 * @returns True if it can be had, false otherwise
 */
export function hasGameFile(folder: TNullable<IGameFolder>, path: string, cache: IGameCache): boolean {
  const place = toPathKey(path);

  return cache.files.has(place) || folder?.files.has(place) === true;
}

/**
 * @description
 * Read a file of the game, whole. A file that was read before is not read again: it is taken from what was read.
 * Any other is read from the game's folder, and comes back with its size and the hash of its bytes.
 * A file that is not there, or that cannot be read, gives a problem and no file. It never throws.
 * A reading can fail with anything, not only with an error, and the problem says what it failed with all the same.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param path - The place of the file in the game's folder, in any letter case
 * @param cache - What was read of the game before, nothing when left out
 * @returns The file, what has been read of the game with it, and what kept it from being read if anything did
 */
export async function loadGameFile(folder: TNullable<IGameFolder>, path: string, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedFile> {
  const place = toPathKey(path);
  const kept = cache.files.get(place);

  if (!isNil(kept)) {
    return { file: kept, cache, problems: [] };
  }

  const file = folder?.files.get(place);

  if (isNil(file)) {
    const message = isNil(folder) ? t("game.pathWasNotKeptAndThereIs", { path }) : t("game.pathIsNotInTheGameFolder", { path });

    return { file: null, cache, problems: [{ code: EGameProblemCode.MISSING_FILE, path, message }] };
  }

  const [error, bytes] = await tryCatch<Error, Uint8Array>(() => file.read());

  if (error !== null) {
    return { file: null, cache, problems: [{ code: EGameProblemCode.UNREADABLE_FILE, path, message: t("common.nameCouldNotBeRead", { name: path, reason: toError(error).message }) }] };
  }

  const source = toSourceFile(place, bytes);

  return { file: source, cache: { ...cache, files: new Map(cache.files).set(place, source) }, problems: [] };
}
