import type { TNullable, TResult } from "@eoussama/core";
import type { IGameProblem, ISourceFile, IStoredGame } from "@satd/game";

import type { StorageError } from "../errors/storage.error.ts";
import type { IGameIndex, IKeptFile } from "../types/game.type.ts";

import { isObject } from "@eoussama/core";
import { EMPTY_GAME_CACHE, storeGameCache } from "@satd/game";
import { GAME_FILE_PREFIX, GAME_FOLDER_KEY, GAME_INDEX_KEY, GAME_INDEX_VERSION } from "../consts/game.const.ts";
import { GAME_STORE } from "../consts/storage.const.ts";
import { transact } from "./database.helper.ts";



/*
 * How the browser keeps what was read of the user's game, in the store of the game.
 *
 * Each file is a record of its own, under its place in the game's folder, in the form the game package stores a game in.
 * So a file is read back by itself the first time it is needed, and is checked then by that package against its own size
 * and hash: a sprite library that is named a week later is there, and nothing is read that is not named.
 * Beside the files is the index, which says which files are kept, and the handle of the folder where the browser gave one.
 * Whatever is kept is a cache. A browser may delete it, and the editor then asks for the files again.
 * See "Keeping the files between visits" in docs/assets.md.
 */

/**
 * @description
 * Check if a value tells of a file that is kept, as the index holds it
 *
 * @param value - The value to check
 * @returns True if it has a place, a name, a size and a hash, false otherwise
 */
function isKeptFile(value: unknown): value is IKeptFile {
  return isObject(value) && typeof value.path === "string" && typeof value.name === "string"
    && typeof value.size === "number" && Number.isFinite(value.size) && typeof value.hash === "string";
}

/**
 * @description
 * Check if a value is a problem with a file of the game, as the index holds one
 *
 * @param value - The value to check
 * @returns True if it has a code, a message and the place of a file or none, false otherwise
 */
function isGameProblem(value: unknown): value is IGameProblem {
  return isObject(value) && typeof value.code === "string" && typeof value.message === "string" && (value.path === null || typeof value.path === "string");
}

/**
 * @description
 * Read the index of the game's files from what the browser kept, which is not trusted: it has to be an index in the version
 * this build reads, with each of its fields of its type. What it lists that does not tell of a file is left out.
 *
 * @param value - What the browser kept
 * @returns The index, or null if what was kept is not one
 */
export function parseGameIndex(value: unknown): TNullable<IGameIndex> {
  if (!isObject(value) || value.version !== GAME_INDEX_VERSION || !Array.isArray(value.files)) {
    return null;
  }

  const { root, readAt, files, archives, problems } = value;

  return (root === null || typeof root === "string") && typeof readAt === "number" && Number.isFinite(readAt)
    ? {
        version: GAME_INDEX_VERSION,
        root,
        readAt,
        files: files.filter(isKeptFile).map(file => ({ path: file.path, name: file.name, size: file.size, hash: file.hash })),
        archives: Array.isArray(archives) ? archives.filter(path => typeof path === "string") : null,
        problems: Array.isArray(problems) ? problems.filter(isGameProblem).map(problem => ({ code: problem.code, path: problem.path, message: problem.message })) : [],
      }
    : null;
}

/**
 * @description
 * Read the index of the game's files the browser keeps
 *
 * @returns A promise that settles with the index, with null if the browser keeps none it can read, or with the error
 */
export async function readGameIndex(): Promise<TResult<StorageError, TNullable<IGameIndex>>> {
  const [error, kept] = await transact<unknown>(GAME_STORE, "readonly", store => store.get(GAME_INDEX_KEY));

  return error === null ? [null, parseGameIndex(kept)] : [error, null];
}

/**
 * @description
 * Read a file of the game as the browser keeps it: in the form the game package stores a game in, which that package
 * reads back and checks. What comes back is not trusted here.
 *
 * @param path - The place of the file in the game's folder
 * @returns A promise that settles with what the browser keeps under that place, which is nothing if it keeps no such file, or with the error
 */
export async function readGameFile(path: string): Promise<TResult<StorageError, unknown>> {
  return transact<unknown>(GAME_STORE, "readonly", store => store.get(`${GAME_FILE_PREFIX}${path}`));
}

/**
 * @description
 * Give the record a file of the game is kept as, in the form the game package stores a game in
 *
 * @param file - The file
 * @returns The record
 */
function toRecord(file: ISourceFile): IStoredGame {
  return storeGameCache({ ...EMPTY_GAME_CACHE, files: new Map([[file.path, file]]) });
}

/**
 * @description
 * Tell of a file of the game without its bytes, as the index lists it
 *
 * @param file - The file
 * @returns What tells it from any other, under its place alone
 */
export function toKeptFile(file: ISourceFile): IKeptFile {
  return { path: file.path, name: file.path, size: file.size, hash: file.hash };
}

/**
 * @description
 * Keep files of the game in the browser, with the index that tells of all that is kept from now on.
 * Everything is written together or not at all: when the writing fails, the browser keeps what it kept before.
 * Files that take the place of everything are written over an emptied store, which keeps only the handle of the folder.
 *
 * @param index - The index of what is kept once the files are written
 * @param files - The files to write, each over the one that is kept under its place
 * @param anew - Whether everything that was kept is let go of first
 * @returns A promise that settles once the files are kept, or with the error that says why they are not
 */
export async function writeGameFiles(index: IGameIndex, files: ReadonlyArray<ISourceFile>, anew: boolean): Promise<TResult<StorageError, null>> {
  const [error] = await transact(GAME_STORE, "readwrite", (store) => {
    if (anew) {
      const folder: IDBRequest<unknown> = store.get(GAME_FOLDER_KEY);

      // The handle of the folder is the one thing that outlives the files, and is put back once they are gone.
      store.clear();
      folder.addEventListener("success", () => {
        if (folder.result !== undefined) {
          store.put(folder.result, GAME_FOLDER_KEY);
        }
      }, { once: true });
    }

    for (const file of files) {
      store.put(toRecord(file), `${GAME_FILE_PREFIX}${file.path}`);
    }

    return store.put(index, GAME_INDEX_KEY);
  });

  return error === null ? [null, null] : [error, null];
}

/**
 * @description
 * Keep more files of the game beside the ones that are kept, such as those of a model that was shown for the first time.
 * The index is read and written in the one transaction, so that what another window added meanwhile stays in it.
 * Nothing is kept once the game was forgotten.
 *
 * @param files - The files, each over the one that is kept under its place if there is one
 * @returns A promise that settles once the files are kept, or with the error that says why they are not
 */
export async function addGameFiles(files: ReadonlyArray<ISourceFile>): Promise<TResult<StorageError, null>> {
  const [error] = await transact(GAME_STORE, "readwrite", (store) => {
    const kept: IDBRequest<unknown> = store.get(GAME_INDEX_KEY);

    kept.addEventListener("success", () => {
      const index = parseGameIndex(kept.result);

      if (index === null) {
        return;
      }

      const given = new Set(files.map(file => file.path));

      for (const file of files) {
        store.put(toRecord(file), `${GAME_FILE_PREFIX}${file.path}`);
      }

      store.put({ ...index, files: [...index.files.filter(file => !given.has(file.path)), ...files.map(toKeptFile)] }, GAME_INDEX_KEY);
    }, { once: true });

    return kept;
  });

  return error === null ? [null, null] : [error, null];
}

/**
 * @description
 * Take files of the game out of the browser, with what the index tells of them. The index is read and written in the one transaction,
 * so that what another window added meanwhile stays in it.
 *
 * @param paths - The places of the files in the game's folder
 * @returns A promise that settles once the files are gone, or with the error that says why they are not
 */
export async function removeGameFiles(paths: ReadonlyArray<string>): Promise<TResult<StorageError, null>> {
  const gone = new Set(paths);

  const [error] = await transact(GAME_STORE, "readwrite", (store) => {
    const kept: IDBRequest<unknown> = store.get(GAME_INDEX_KEY);

    kept.addEventListener("success", () => {
      const index = parseGameIndex(kept.result);

      if (index !== null) {
        paths.forEach(path => store.delete(`${GAME_FILE_PREFIX}${path}`));
        store.put({ ...index, files: index.files.filter(file => !gone.has(file.path)) }, GAME_INDEX_KEY);
      }
    }, { once: true });

    return kept;
  });

  return error === null ? [null, null] : [error, null];
}

/**
 * @description
 * Take everything the browser keeps of the game out of it: its files, their index and the handle of its folder.
 * Emptying a store that holds nothing is no failure.
 *
 * @returns A promise that settles once nothing is kept, or with the error that says why something still is
 */
export async function clearGame(): Promise<TResult<StorageError, null>> {
  const [error] = await transact(GAME_STORE, "readwrite", store => store.clear());

  return error === null ? [null, null] : [error, null];
}

/**
 * @description
 * Read the handle of the game's folder the browser keeps, with which the folder is read again without being picked again.
 * Only a browser with a directory picker gives one. What comes back is not trusted to be one.
 *
 * @returns A promise that settles with the handle, with null if the browser keeps none, or with the error
 */
export async function readGameFolder(): Promise<TResult<StorageError, TNullable<FileSystemDirectoryHandle>>> {
  const [error, kept] = await transact<unknown>(GAME_STORE, "readonly", store => store.get(GAME_FOLDER_KEY));

  if (error !== null) {
    return [error, null];
  }

  return [null, isObject(kept) && kept.kind === "directory" && typeof kept.name === "string" ? kept as unknown as FileSystemDirectoryHandle : null];
}

/**
 * @description
 * Keep the handle of the game's folder in the browser, in place of the one it kept, or let go of it
 *
 * @param folder - The handle the directory picker gave, or null to keep none
 * @returns A promise that settles once the handle is kept or gone, or with the error that says why it is not
 */
export async function writeGameFolder(folder: TNullable<FileSystemDirectoryHandle>): Promise<TResult<StorageError, null>> {
  const [error] = folder === null
    ? await transact(GAME_STORE, "readwrite", store => store.delete(GAME_FOLDER_KEY))
    : await transact(GAME_STORE, "readwrite", store => store.put(folder, GAME_FOLDER_KEY));

  return error === null ? [null, null] : [error, null];
}
