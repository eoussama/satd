import type { IGameCache, IGameFile, IGameFolder } from "@satd/game";

import type { IGameSource } from "../types/index.ts";

import { open, readdir, realpath, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { tryCatch } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { EGamePart, EMPTY_GAME_CACHE, findGameFolder, loadFontData, loadFontSheets, loadTextures, trimGameCache } from "@satd/game";
import { ECommandKind } from "@satd/layout";
import { toSpriteKey } from "@satd/raster";
import { toFullPath } from "./file.helper.ts";
import { LETTER_DATA } from "./letters.helper.ts";
import { standIn, standInModel, standInPicture, tellModels, tellPictures } from "./stand-in.helper.ts";



/**
 * @description
 * The folders of the game that hold what is drawn with. The others, with the sound and the videos, are not looked into.
 */
const FOLDERS: ReadonlyArray<string> = ["data", "models", "anim", "samp"];

/**
 * @description
 * How many files of the game are kept in memory before those go that are only of models no screen shows
 */
const MOST_FILES = 300;

/**
 * @description
 * What the server draws with where it knows no game
 *
 * @param problem - What is wrong with the folder that was given, or null where none was
 * @returns That
 */
export function createStandIn(problem: string | null = null): IGameSource {
  return { folder: null, problem, data: LETTER_DATA, draw: async list => standIn(list) };
}

/**
 * @description
 * Make a file of the disk one the game package reads, all of it or a part
 *
 * @param root - The folder of the game
 * @param path - Where the file is
 * @returns The file
 */
async function toGameFile(root: string, path: string): Promise<IGameFile> {
  const { size } = await stat(path);

  return {
    path: relative(root, path),
    size,
    read: async (offset = 0, length = size - offset) => {
      const file = await open(path);

      try {
        const bytes = new Uint8Array(Math.max(0, Math.min(length, size - offset)));

        await file.read(bytes, 0, bytes.length, offset);

        return bytes;
      }
      finally {
        await file.close();
      }
    },
  };
}

/**
 * @description
 * List what is in a folder. Of a link it is told what that leads to, as a large folder of the game can be on another disk.
 *
 * @param folder - The folder
 * @returns A promise that settles with each folder and each file in it, without what cannot be read
 */
async function listEntries(folder: string): Promise<ReadonlyArray<{ readonly name: string; readonly path: string; readonly isFolder: boolean }>> {
  const entries = await readdir(folder, { withFileTypes: true });
  const listed = await Promise.all(entries.map(async (entry) => {
    const path = join(folder, entry.name);
    const kind = entry.isSymbolicLink() ? await stat(path).catch(() => null) : entry;

    return kind === null || !(kind.isDirectory() || kind.isFile()) ? [] : [{ name: entry.name, path, isFolder: kind.isDirectory() }];
  }));

  return listed.flat();
}

/**
 * @description
 * List the files of a folder and of those in it. What cannot be read is left out: the rest of the game is there all the same.
 *
 * @param folder - The folder
 * @param seen - The folders that were looked into, by where they really are: a link can lead back to one
 * @returns A promise that settles with where each file is
 */
async function listFiles(folder: string, seen: Set<string>): Promise<Array<string>> {
  const real = await realpath(folder).catch(() => null);

  if (real === null || seen.has(real)) {
    return [];
  }

  seen.add(real);

  const entries = await listEntries(folder).catch(() => []);
  const listed = await Promise.all(entries.map(async ({ isFolder, path }) => isFolder ? listFiles(path, seen) : [path]));

  return listed.flat();
}

/**
 * @description
 * List what the folder of the game has that a screen can be drawn with
 *
 * @param root - The folder
 * @returns A promise that settles with the folder as the game package reads it
 */
async function readFolder(root: string): Promise<IGameFolder> {
  const entries = await listEntries(root);
  const seen = new Set<string>();
  const listed = await Promise.all(entries.filter(({ isFolder, name }) => isFolder && FOLDERS.includes(name.toLowerCase())).map(async ({ path }) => listFiles(path, seen)));
  const files = await Promise.all(listed.flat().map(async path => toGameFile(root, path).catch(() => null)));

  return findGameFolder(files.filter(file => file !== null));
}

/**
 * @description
 * Draw with the files of the person's own game, which are read from their disk as they are needed and go nowhere.
 * Where the folder is not the game's, or its fonts cannot be read, the server draws with what stands in for them and says so.
 *
 * @param path - The folder of the game, or nothing
 * @returns A promise that settles with what the server draws with
 */
export async function openGame(path: string | undefined): Promise<IGameSource> {
  if (path === undefined || path.trim() === "") {
    return createStandIn();
  }

  const root = toFullPath(path.trim());
  const [error, folder] = await tryCatch<NodeJS.ErrnoException, IGameFolder>(async () => readFolder(root));

  if (error !== null) {
    return createStandIn(error.code === "ENOENT" || error.code === "ENOTDIR" ? `There is no folder at ${root}.` : `The folder ${root} cannot be read.`);
  }

  const fonts = await loadFontData(folder, { ...EMPTY_GAME_CACHE });
  const isReadable = folder.parts.every(({ missing, part }) => part !== EGamePart.FONT_SHEETS || missing.length === 0);

  if (fonts.data === null || !isReadable) {
    return createStandIn(`${root} is not the folder of GTA San Andreas: data/fonts.dat or models/fonts.txd is not in it. Give the folder gta_sa.exe is in.`);
  }

  const sheets = Object.values(EFontSheet);
  const read = await loadFontSheets(folder, sheets, fonts.cache);

  // A screen without its letters would be held for a wrong one.
  if (read.sheets.size < sheets.length) {
    return createStandIn(`The letters in models/fonts.txd of ${root} cannot be read, so nothing is drawn with that game: the file is damaged, or is one of a mod that lacks some.`);
  }

  let { cache }: { cache: IGameCache } = read;

  return {
    folder: root,
    problem: null,
    data: fonts.data,
    draw: async (list) => {
      const loaded = await loadTextures(folder, list, cache);

      // The files of every model that was ever looked at would stay otherwise, for as long as the server runs. One that is let go of is read again when it is needed.
      cache = loaded.cache.files.size > MOST_FILES ? (await trimGameCache(folder, [list], loaded.cache)).cache : loaded.cache;

      const lost = list.commands.filter(command => command.kind === ECommandKind.PREVIEW).filter(({ textdrawId }) => !loaded.textures.previews.has(textdrawId));
      const previews = new Map([...loaded.textures.previews, ...lost.map(command => [command.textdrawId, standInModel(command)] as const)]);
      const gone = list.commands.filter(command => command.kind === ECommandKind.SPRITE).map(({ name }) => toSpriteKey(name)).filter(key => !loaded.textures.sprites.has(key));
      const sprites = new Map([...loaded.textures.sprites, ...gone.map(key => [key, standInPicture(key)[0]] as const)]);

      // What is wrong with the files is of no use to whoever designs a screen: what does not show as itself is.
      return { textures: { ...loaded.textures, previews, sprites }, notes: [...tellPictures(gone), ...tellModels(lost.map(({ preview }) => preview.model))] };
    },
  };
}
