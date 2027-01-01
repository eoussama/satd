import type { IGameFile, IGameFolder } from "@satd/game";

import type { IKeptFile, IListedFile } from "../types/game.type.ts";

import { CLIENT_ARCHIVE_PATHS, findGameFolder, restoreGameCache, splitPath, toPathKey } from "@satd/game";
import { t } from "@satd/language";
import { readGameFile } from "../storage/game.helper.ts";



/**
 * @description
 * A file the game's folder has, with its place there
 */
export interface IPlacedFile {

  /**
   * @description
   * Its place in the game's folder: its path from the folder in small letters, with a slash between its names
   */
  readonly place: string;

  /**
   * @description
   * The file, under its path from the game's folder with its name as it is written
   */
  readonly file: IGameFile;
}

/**
 * @description
 * The place of each archive the client reads models from, in the form paths are compared in
 */
const ARCHIVE_PLACES: ReadonlySet<string> = new Set(CLIENT_ARCHIVE_PATHS.map(toPathKey));

/**
 * @description
 * Check if a place in the game's folder is that of an archive of models, which is read in parts and never kept
 *
 * @param place - The place, in the form paths are compared in
 * @returns True if the game keeps an archive of models there, false otherwise
 */
export function isArchivePlace(place: string): boolean {
  return ARCHIVE_PLACES.has(place);
}

/**
 * @description
 * Make the file of a listing the game package reads from a file the browser handed over.
 * Nothing is read until its bytes are asked for, all of them or a part.
 *
 * @param listed - The file, with its path in what the user picked
 * @returns The file of the listing
 */
export function toGameFile(listed: IListedFile): IGameFile {
  return {
    path: listed.path,
    size: listed.file.size,
    read: async (offset = 0, length = listed.file.size - offset) => new Uint8Array(await listed.file.slice(offset, offset + length).arrayBuffer()),
  };
}

/**
 * @description
 * Tell each file of a game folder by its place there, under its path from that folder with its name as it is written.
 * The path a browser gave it, with the folders above the game's, is let go of: it is of one picking, and is kept nowhere.
 * The name keeps its letter case, which is how a sprite library is offered to a user.
 *
 * @param folder - The game's folder, as it was found in a listing
 * @returns Its files, each with its place
 */
export function placeFiles(folder: IGameFolder): Array<IPlacedFile> {
  return Array.from(folder.files, ([place, file]) => {
    const name = splitPath(file.path).at(-1) ?? "";
    const path = `${place.slice(0, place.lastIndexOf("/") + 1)}${name}`;

    return { place, file: { path, size: file.size, read: file.read } };
  });
}

/**
 * @description
 * Make a game folder of files that are told by their place in it
 *
 * @param files - The files, each under its path from the game's folder
 * @returns The game's folder, which starts where the paths do
 */
export function toFolder(files: ReadonlyArray<IPlacedFile>): IGameFolder {
  return findGameFolder(files.map(placed => placed.file));
}

/**
 * @description
 * Read a file from where the browser keeps it, through the check of the game package:
 * a file that is gone, or that is no longer the file its size and its hash tell of, is not read
 *
 * @param place - The place of the file in the game's folder
 * @param offset - Where the part to read starts, the start of the file unless given
 * @param length - How many bytes the part holds, the rest of the file unless given
 * @returns A promise that settles with the bytes, or rejects with why they cannot be had
 */
async function readKept(place: string, offset: number = 0, length?: number): Promise<Uint8Array> {
  const [error, kept] = await readGameFile(place);

  if (error !== null) {
    throw error;
  }

  if (kept === undefined) {
    throw new Error(t("game.thisBrowserNoLongerKeepsIt"));
  }

  const restored = restoreGameCache(kept);
  const file = restored.cache.files.get(place);

  if (file === undefined) {
    throw new Error(restored.problems[0]?.message ?? t("game.whatThisBrowserKeptOfItCannot"));
  }

  return offset === 0 && length === undefined ? file.bytes : file.bytes.subarray(offset, length === undefined ? undefined : offset + length);
}

/**
 * @description
 * Tell files the browser keeps as files of a game folder, each of which is read from the storage when it is asked for.
 * A file that was taken out of an archive is among them under the archive, as if that were a folder.
 *
 * @param kept - What tells of the files, as the index of what the browser keeps has it
 * @returns The files, each with its place
 */
export function toKeptFiles(kept: ReadonlyArray<IKeptFile>): Array<IPlacedFile> {
  return kept.map(file => ({
    place: file.path,
    file: { path: file.name, size: file.size, read: async (offset?: number, length?: number) => readKept(file.path, offset, length) },
  }));
}
