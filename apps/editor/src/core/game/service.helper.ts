import type { TNullable } from "@eoussama/core";
import type { IGameCache, IGameFile, IGameFolder, IGameProblem, ISourceFile } from "@satd/game";
import type { IDisplayList, IRectangle } from "@satd/layout";

import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { IGameIndex, IGameProgress, IGameRead, IGameReport, IGameService, IKeptFile, ILibraryListing, IListedFile, ITextureBundle, ITextureNeeds, IThumbnail } from "../types/game.type.ts";

import { getGlyphQuad } from "@satd/fonts";
import {
  BUTTONS_PATH,
  EGamePart,
  EGameProblemCode,
  EMPTY_GAME_CACHE,
  findGameFolder,
  FONT_DATA_PATH,
  FONT_SHEETS_PATH,
  getLibraryPath,
  listLibraries,
  loadDictionary,
  loadFontData,
  loadFontSheets,
  loadGameFile,
  loadLibrary,
  loadSprite,
  loadTextures,
  refreshGameCache,
  restoreGameCache,
  splitPath,
  toPathKey,
} from "@satd/game";
import { ECommandKind } from "@satd/layout";
import { GAME_INDEX_VERSION } from "../consts/game.const.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { clearGame, readGameFile, readGameIndex, writeGameFiles } from "../storage/game.helper.ts";
import { toThumbnail } from "./thumbnail.helper.ts";



/**
 * @description
 * The place of the file of glyph widths, in the form paths are compared in
 */
const FONT_DATA_PLACE = toPathKey(FONT_DATA_PATH);

/**
 * @description
 * The place of the dictionary of the font sheets, in the form paths are compared in
 */
const FONT_SHEETS_PLACE = toPathKey(FONT_SHEETS_PATH);

/**
 * @description
 * The rectangle of a command that is listed only to name the texture it reads, and paints nothing
 */
const NOWHERE: IRectangle = { left: 0, top: 0, right: 0, bottom: 0 };

/**
 * @description
 * A file the game's folder has, with its place there
 */
interface IPlacedFile {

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
 * Make the file of a listing the game package reads from a file the browser handed over.
 * Nothing is read until its bytes are asked for, all of them or a part.
 *
 * @param listed - The file, with its path in what the user picked
 * @returns The file of the listing
 */
function toGameFile(listed: IListedFile): IGameFile {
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
function placeFiles(folder: IGameFolder): Array<IPlacedFile> {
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
function toFolder(files: ReadonlyArray<IPlacedFile>): IGameFolder {
  return findGameFolder(files.map(placed => placed.file));
}

/**
 * @description
 * Tell which files of a game folder the editor reads and keeps: the widths of the glyphs, the font sheets,
 * the pictures of the buttons, and the file of every sprite library the folder has. They are a few megabytes in all.
 * The archives of the models, which are hundreds of times that, are not among them.
 *
 * @param folder - The game's folder
 * @returns The place of each of those files that the folder has
 */
function findWanted(folder: IGameFolder): Array<string> {
  const places = [FONT_DATA_PATH, FONT_SHEETS_PATH, BUTTONS_PATH, ...listLibraries(folder).map(library => getLibraryPath(library.name))].map(toPathKey);

  return Array.from(new Set(places)).filter(place => folder.files.has(place));
}

/**
 * @description
 * List the textures a screen needs as the display list the game package reads them from:
 * a command for each sheet, each sprite and each button, which paints nothing
 *
 * @param needs - The sheets, the sprites and the buttons to read
 * @returns A display list that reads them and nothing else
 */
function toNeedsList(needs: ITextureNeeds): IDisplayList {
  return {
    commands: [
      ...needs.sheets.map(sheet => ({ kind: ECommandKind.GLYPH, textdrawId: "", rectangle: NOWHERE, sheet, texture: getGlyphQuad(0), color: 0 })),
      ...needs.sprites.map(name => ({ kind: ECommandKind.SPRITE, textdrawId: "", rectangle: NOWHERE, name, color: 0 })),
      ...needs.buttons.map(button => ({ kind: ECommandKind.BUTTON, textdrawId: "", rectangle: NOWHERE, button, color: 0 })),
    ],
    flushes: [],
    textdraws: [],
  };
}

/**
 * @description
 * Create what reads the user's game and answers for it. It holds the game's folder and what was read of it,
 * and nothing else does.
 *
 * What it reads at once, and what it leaves for later, follows what a game costs (docs/assets.md, "Budgets"):
 *
 * - When a folder is handed over, the bytes of every file the editor reads are copied to the browser's storage at once:
 *   the two font files, the pictures of the buttons and every sprite library, a few megabytes in all.
 *   The folder is then never needed again, and a library that is first named a week later is there.
 *   Each library is checked as it is copied, by reading its headers, so that what the game would refuse is told at once.
 * - Decoding is what takes memory, so nothing is decoded until it is asked for: a font sheet when a text is first painted,
 *   a texture when a sprite first names it or a list first shows it.
 * - On a later visit only the index is read, and the two font files, which every text needs. Any other file is read
 *   from the storage the first time something names it, and is checked then against the size and the hash it was kept with.
 *
 * @param now - Tells the time, in milliseconds since the first of January 1970
 * @returns The service
 */
export function createGameService(now: () => number = Date.now): IGameService {
  let folder: TNullable<IGameFolder> = null;
  let cache: IGameCache = EMPTY_GAME_CACHE;
  let index: TNullable<IGameIndex> = null;
  let unkept: TNullable<string> = null;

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
  const readKept = async (place: string, offset: number = 0, length?: number): Promise<Uint8Array> => {
    const [error, kept] = await readGameFile(place);

    if (error !== null) {
      throw error;
    }

    if (kept === undefined) {
      throw new Error("This browser no longer keeps it.");
    }

    const restored = restoreGameCache(kept);
    const file = restored.cache.files.get(place);

    if (file === undefined) {
      throw new Error(restored.problems[0]?.message ?? "What this browser kept of it cannot be read.");
    }

    return offset === 0 && length === undefined ? file.bytes : file.bytes.subarray(offset, length === undefined ? undefined : offset + length);
  };

  /**
   * @description
   * Tell the files the browser keeps as files of a game folder, each of which is read from the storage when it is asked for
   *
   * @param kept - The index of what the browser keeps
   * @returns The files, each with its place
   */
  const toKeptFiles = (kept: IGameIndex): Array<IPlacedFile> => {
    return kept.files.map(file => ({
      place: file.path,
      file: { path: file.name, size: file.size, read: async (offset?: number, length?: number) => readKept(file.path, offset, length) },
    }));
  };

  /**
   * @description
   * Tell what is known of the game now. The widths of the glyphs are read, and the headers of the font sheets,
   * which are what every text needs and what a user is told of first.
   *
   * @param from - The game's folder
   * @param about - The index of what was read of it
   * @returns A promise that settles with the report
   */
  const describe = async (from: IGameFolder, about: IGameIndex): Promise<IGameReport> => {
    const data = await loadFontData(from, cache);
    const sheets = await loadFontSheets(from, [], data.cache);

    cache = sheets.cache;

    return {
      root: about.root,
      readAt: about.readAt,
      parts: from.parts.filter(part => part.part !== EGamePart.MODELS),
      // A file that is missing is told with the thing it is a part of, and not once more as a problem.
      problems: [...data.problems, ...sheets.problems, ...about.problems].filter(problem => problem.code !== EGameProblemCode.MISSING_FILE),
      data: data.data,
      isStock: data.isStock,
      sheets: sheets.kind,
      libraries: listLibraries(from),
      files: about.files.length,
      bytes: about.files.reduce((bytes, file) => bytes + file.size, 0),
      unkept,
    };
  };

  return {
    async read(files: ReadonlyArray<IListedFile>, reading: TGameReading, onProgress: (progress: IGameProgress) => void): Promise<IGameRead> {
      const found = findGameFolder(files.map(toGameFile));
      const fresh = placeFiles(found);

      if (findWanted(toFolder(fresh)).length === 0) {
        return { report: null, refused: null, changed: [], added: [] };
      }

      const problems: Array<IGameProblem> = [];
      const before = reading === EGameReading.REFRESH && folder !== null ? index : null;
      let read: IGameCache = EMPTY_GAME_CACHE;
      let changed: ReadonlyArray<string> = [];
      let placed = fresh;
      // The files the browser keeps whole. A reading it could not keep left it with none of them.
      let intact: ReadonlyMap<string, ISourceFile> = new Map();

      if (before !== null) {
        // Every file that was kept is read back, to be held against the one the folder has now.
        for (const kept of before.files) {
          read = (await loadGameFile(folder, kept.path, read)).cache;
        }

        intact = unkept === null ? read.files : intact;

        const refreshed = await refreshGameCache(read, toFolder(fresh));
        const given = new Set(fresh.map(file => file.place));

        read = { ...EMPTY_GAME_CACHE, files: refreshed.cache.files };
        changed = refreshed.changed;
        problems.push(...refreshed.problems);

        // What the folder no longer has stays as it was kept.
        placed = [...fresh, ...toKeptFiles(before).filter(file => !given.has(file.place))];
      }

      const next = toFolder(placed);
      const wanted = findWanted(next);
      const names = new Map(placed.map(file => [file.place, file.file.path]));
      let refused: TNullable<string> = null;
      let isUsable = false;

      for (const [done, place] of wanted.entries()) {
        onProgress({ done, total: wanted.length, path: names.get(place) ?? place });

        const loaded = place === FONT_DATA_PLACE ? await loadFontData(next, read) : await loadDictionary(next, place, read);

        read = loaded.cache;
        isUsable ||= ("data" in loaded ? loaded.data : loaded.dictionary) !== null;
        refused ??= loaded.problems[0]?.message ?? null;

        // What is wrong with the font sheets is told with the fonts, each time the game is described.
        if (place !== FONT_SHEETS_PLACE && place !== FONT_DATA_PLACE) {
          problems.push(...loaded.problems);
        }
      }

      // Files the game could read none of are no game, and do not take the place of one.
      if (!isUsable) {
        return { report: null, refused, changed: [], added: [] };
      }

      onProgress({ done: wanted.length, total: wanted.length, path: null });

      const kept = Array.from(read.files.values(), (file): IKeptFile => ({ path: file.path, name: names.get(file.path) ?? file.path, size: file.size, hash: file.hash }));
      const written = Array.from(read.files.values()).filter(file => intact.get(file.path)?.hash !== file.hash);
      const known = new Set(before?.files.map(file => file.path));
      const added = before === null ? [] : kept.map(file => file.path).filter(path => !known.has(path));
      // A file handed over by itself says nothing of the folder the others came from.
      const root = found.root ?? before?.root ?? null;
      const listed: IGameIndex = { version: GAME_INDEX_VERSION, root, readAt: now(), files: kept, problems };
      const [error] = await writeGameFiles(listed, written, before === null || unkept !== null);

      index = listed;
      unkept = error?.message ?? null;

      if (error === null) {
        // From here on a file is read from where the browser keeps it, the first time something names it.
        folder = toFolder(toKeptFiles(listed));
        cache = { ...EMPTY_GAME_CACHE, files: new Map(Array.from(read.files).filter(([place]) => place === FONT_DATA_PLACE || place === FONT_SHEETS_PLACE)) };
      }
      else {
        // A browser that keeps nothing leaves the files where they were read to, until the window is closed.
        folder = next;
        cache = { ...EMPTY_GAME_CACHE, files: read.files };
      }

      return { report: await describe(folder, listed), refused: null, changed, added };
    },

    async restore(): Promise<TNullable<IGameReport>> {
      const [error, kept] = await readGameIndex();

      if (error !== null || kept === null) {
        return null;
      }

      index = kept;
      unkept = null;
      folder = toFolder(toKeptFiles(kept));
      cache = EMPTY_GAME_CACHE;

      return describe(folder, kept);
    },

    async forget(): Promise<void> {
      const [error] = await clearGame();

      // Files the browser still keeps are not forgotten, and the game stays known. One that kept none has none to take out.
      if (error !== null && unkept === null) {
        throw error;
      }

      folder = null;
      index = null;
      unkept = null;
      cache = EMPTY_GAME_CACHE;
    },

    async textures(needs: ITextureNeeds): Promise<ITextureBundle> {
      if (folder === null) {
        return { sheets: [], sprites: [], buttons: [], problems: [] };
      }

      const loaded = await loadTextures(folder, toNeedsList(needs), cache);

      // What was decoded is handed over, and is not held here as well: it is decoded again if it is ever asked for again.
      cache = { ...loaded.cache, sheets: EMPTY_GAME_CACHE.sheets, pictures: EMPTY_GAME_CACHE.pictures };

      return {
        sheets: Array.from(loaded.textures.sheets),
        sprites: Array.from(loaded.textures.sprites),
        buttons: Array.from(loaded.textures.buttons),
        problems: loaded.problems,
      };
    },

    async library(library: string): Promise<ILibraryListing> {
      if (folder === null) {
        return { textures: [], problems: [] };
      }

      const loaded = await loadLibrary(folder, library, cache);

      cache = loaded.cache;

      return { textures: loaded.textures, problems: loaded.problems };
    },

    async thumbnail(library: string, texture: string, size: number): Promise<TNullable<IThumbnail>> {
      if (folder === null) {
        return null;
      }

      const loaded = await loadSprite(folder, library, texture, cache);

      // The file and its headers are kept for the next texture of the library, and the picture at full size is not.
      cache = { ...loaded.cache, pictures: cache.pictures };

      return loaded.picture === null ? null : toThumbnail(loaded.picture, size);
    },
  };
}
