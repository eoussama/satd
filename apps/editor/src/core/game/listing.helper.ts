import type { TNullable, TResult } from "@eoussama/core";

import type { IListedFile } from "../types/game.type.ts";

import { tryCatch } from "@eoussama/core";
import { GAME_DICTIONARIES, GAME_PART_PATHS, LIBRARY_EXTENSION, PREVIEW_PATHS } from "@satd/game";
import { t } from "@satd/language";



/*
 * The ways a browser has of handing a page the files of a folder, each of which ends as one listing (docs/assets.md,
 * "Getting the files in a browser"): the directory picker where a browser has one, a folder or files dropped on the page,
 * and a file input, for a whole folder or for files. A page cannot read a folder on its own.
 * Nothing is read here. A listing is the files with their paths, and whoever reads it decides which it reads.
 */

/**
 * @description
 * What the directory picker remembers the game's folder under, so that it opens where it was last opened
 */
const PICKER_ID = "satd-game";

/**
 * @description
 * How many files and folders a walk through a folder looks at before it stops. A game folder has a few thousand at most:
 * what has more than this is no game folder, and is not walked to its end.
 */
const WALK_LIMIT = 50_000;

/**
 * @description
 * The extensions of the files the editor knows a game by, each with its dot and in small letters.
 * They are the extensions of the places the game package looks for a file in, and no list of this file's own.
 */
const EXTENSIONS: ReadonlySet<string> = new Set([...Object.values(GAME_PART_PATHS).flat(), ...GAME_DICTIONARIES.values(), ...PREVIEW_PATHS, LIBRARY_EXTENSION].map((path) => {
  return path.slice(path.lastIndexOf(".")).toLowerCase();
}));

/**
 * @description
 * Check if a file may be one the editor reads of a game, going by its extension alone.
 * It only keeps a listing short: of a folder with thousands of sounds and maps, a few dozen files are handed on.
 * Which of those the editor reads is decided by where each lies, and what each holds is checked when it is read.
 *
 * @param name - The name of the file, or its path
 * @returns True if the file has the extension of one the editor reads, false otherwise
 */
export function isGameFile(name: string): boolean {
  const dot = name.lastIndexOf(".");

  return dot !== -1 && EXTENSIONS.has(name.slice(dot).toLowerCase());
}

/**
 * @description
 * Check if the browser has a directory picker, which hands a page a folder it can be let into again on a later visit
 *
 * @returns True if it has one, false otherwise
 */
export function hasDirectoryPicker(): boolean {
  return typeof window.showDirectoryPicker === "function";
}

/**
 * @description
 * Check if a file input of the browser takes a whole folder, with every file under it
 *
 * @returns True if it does, false otherwise
 */
export function hasFolderInput(): boolean {
  return "webkitdirectory" in HTMLInputElement.prototype;
}

/**
 * @description
 * List the files a file input was given: a whole folder, each file with its path from the folder that was picked,
 * or files picked one by one, each by its name
 *
 * @param files - The files of the input
 * @returns The files the editor may read, each with its path
 */
export function listInput(files: Iterable<File>): Array<IListedFile> {
  // A file that was picked by itself has no path, and not every browser says so with an empty one.
  return Array.from(files)
    .filter(file => isGameFile(file.name))
    .map(file => ({ path: typeof file.webkitRelativePath === "string" && file.webkitRelativePath !== "" ? file.webkitRelativePath : file.name, file }));
}

/**
 * @description
 * List the files of a folder the directory picker gave, every folder under it included
 *
 * @param folder - The handle of the folder
 * @returns A promise that settles with the files the editor may read, each with its path from the folder, the name of the folder first
 */
export async function listFolder(folder: FileSystemDirectoryHandle): Promise<Array<IListedFile>> {
  const listed: Array<IListedFile> = [];
  const waiting: Array<readonly [path: string, folder: FileSystemDirectoryHandle]> = [[folder.name, folder]];
  let seen = 0;

  for (let next = waiting.shift(); next !== undefined && seen < WALK_LIMIT; next = waiting.shift()) {
    const [path, directory] = next;

    for await (const [name, handle] of directory.entries()) {
      seen++;

      if (handle.kind === "directory") {
        waiting.push([`${path}/${name}`, handle]);
      }
      else if (isGameFile(name)) {
        listed.push({ path: `${path}/${name}`, file: await handle.getFile() });
      }
    }
  }

  return listed;
}

/**
 * @description
 * Ask the user for the game's folder with the directory picker of the browser
 *
 * @returns A promise that settles with the handle of the folder, with null if the user gave up, or with the error the picker failed with
 */
export async function pickFolder(): Promise<TResult<Error, TNullable<FileSystemDirectoryHandle>>> {
  const [error, folder] = await tryCatch<Error, FileSystemDirectoryHandle>(async () => {
    if (window.showDirectoryPicker === undefined) {
      throw new Error(t("game.thisBrowserHasNoDirectoryPicker"));
    }

    return window.showDirectoryPicker({ id: PICKER_ID, mode: "read" });
  });

  if (error === null) {
    return [null, folder];
  }

  // The user closing the picker without picking is no failure.
  return error.name === "AbortError" ? [null, null] : [error, null];
}

/**
 * @description
 * Read every entry of a dropped folder, which a browser hands over a few at a time
 *
 * @param folder - The dropped folder
 * @returns A promise that settles with the entries right under it
 */
async function readEntries(folder: FileSystemDirectoryEntry): Promise<Array<FileSystemEntry>> {
  const reader = folder.createReader();
  const entries: Array<FileSystemEntry> = [];

  for (;;) {
    const batch = await new Promise<Array<FileSystemEntry>>((resolve, reject) => reader.readEntries(resolve, reject));

    if (batch.length === 0) {
      return entries;
    }

    entries.push(...batch);
  }
}

/**
 * @description
 * Read what a dropped item is: the entry of a file or of a folder.
 * Not every browser tells of entries, and an item of one that does not is known as a file alone.
 *
 * @param item - The item, as the drop tells of it
 * @returns Its entry, or null if it is no file or the browser tells of no entries
 */
function toEntry(item: DataTransferItem): TNullable<FileSystemEntry> {
  return item.kind === "file" && typeof item.webkitGetAsEntry === "function" ? item.webkitGetAsEntry() : null;
}

/**
 * @description
 * Check if what was dropped on the page is of a game: a folder, or a file with the extension of one the editor reads.
 * It has to be asked while the drop is being told of, which is the only time the browser gives what was dropped.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @returns True if the drop is for the game, false if it is some other file, such as a project
 */
export function isGameDrop(transfer: DataTransfer): boolean {
  const hasFolder = Array.from(transfer.items).some(item => toEntry(item)?.isDirectory === true);

  return hasFolder || Array.from(transfer.files).some(file => isGameFile(file.name));
}

/**
 * @description
 * List the files that were dropped on the page: every file under a dropped folder, with its path from that folder
 * and the name of the folder first, and each file that was dropped on its own, by its name.
 * It has to be called while the drop is being told of, which is the only time the browser gives what was dropped:
 * what was dropped is taken at once, and walked through after.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @returns A promise that settles with the files the editor may read, each with its path
 */
export async function listDrop(transfer: DataTransfer): Promise<Array<IListedFile>> {
  const entries = Array.from(transfer.items).flatMap(item => toEntry(item) ?? []);
  const loose = Array.from(transfer.files);
  const listed: Array<IListedFile> = [];
  const waiting = entries.filter((entry): entry is FileSystemDirectoryEntry => entry.isDirectory);
  let seen = 0;

  // A browser that tells of no folder has only the files themselves to give.
  if (entries.length === 0) {
    return listInput(loose);
  }

  for (const entry of entries) {
    if (entry.isFile && isGameFile(entry.name)) {
      listed.push({ path: entry.name, file: await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject)) });
    }
  }

  for (let folder = waiting.shift(); folder !== undefined && seen < WALK_LIMIT; folder = waiting.shift()) {
    for (const entry of await readEntries(folder)) {
      seen++;

      if (entry.isDirectory) {
        waiting.push(entry as FileSystemDirectoryEntry);
      }
      else if (isGameFile(entry.name)) {
        // The path of an entry starts with a slash, at the folder that was dropped.
        listed.push({ path: entry.fullPath.replace(/^\/+/, ""), file: await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject)) });
      }
    }
  }

  return listed;
}

/**
 * @description
 * Get the handle of a folder that was dropped on the page, with which the folder can be read again on a later visit.
 * Only a browser with the File System Access API gives one, and it gives none of a folder it keeps pages out of.
 * It has to be called while the drop is being told of, which is the only time the browser gives what was dropped.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @returns A promise that settles with the handle, or with null when no folder was dropped, more than one was, or the browser gives none
 */
export async function takeDroppedFolder(transfer: DataTransfer): Promise<TNullable<FileSystemDirectoryHandle>> {
  const folders = Array.from(transfer.items).filter(item => toEntry(item)?.isDirectory === true);
  const [folder] = folders;

  if (folder === undefined || folders.length > 1) {
    return null;
  }

  const [, handle] = await tryCatch<Error, TNullable<FileSystemHandle>>(async () => await folder.getAsFileSystemHandle?.() ?? null);

  return handle?.kind === "directory" ? handle as FileSystemDirectoryHandle : null;
}
