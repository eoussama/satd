import type { TNullable } from "@eoussama/core";
import type { ICustomModel, IGameCache, IGameFile, IGameFolder, IGamePart, IGameProblem, ISourceFile } from "@satd/game";
import type { IDisplayList, IPreviewCommand, IRectangle } from "@satd/layout";
import type { IModelTable } from "@satd/preview";

import type { TArchiveReach } from "../enums/archive-reach.enum.ts";
import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { ICustomEntry, ICustomGiven, ICustomStatus, ICustomTaking } from "../types/custom.type.ts";
import type { IGameIndex, IGameProgress, IGameRead, IGameReport, IGameService, IGameTally, IKeptFile, ILibraryListing, IListedFile, ITextureBundle, ITextureNeeds, IThumbnail } from "../types/game.type.ts";
import type { IModelNames, IPreviewAnswer } from "../types/preview.type.ts";
import type { IPlacedFile } from "./folder.helper.ts";

import { CLIENT_DEFINITIONS } from "@satd/catalog";
import { getGlyphQuad } from "@satd/fonts";
import {
  addCustomModel,
  ANIMATION_GROUPS_PATH,
  ANIMATIONS_PATH,
  BUTTONS_PATH,
  CUSTOM_DEFINITIONS_PATH,
  DEFAULT_DEFINITION_PATHS,
  DEFAULT_LIST_PATH,
  EGamePart,
  EGameProblemCode,
  EMPTY_GAME_CACHE,
  findArchivePath,
  findGameFolder,
  FONT_DATA_PATH,
  FONT_SHEETS_PATH,
  getLibraryPath,
  HANDLING_PATH,
  listCustomModels,
  listLibraries,
  loadDefinitions,
  loadDictionary,
  loadFontData,
  loadFontSheets,
  loadGameFile,
  loadLibrary,
  loadModel,
  loadPreview,
  loadSprite,
  loadTextures,
  MAP_LIST_PATH,
  refreshGameCache,
  removeCustomModel,
  SAMP_DEFINITIONS_PATH,
  toCustomPlace,
  toPathKey,
  trimGameCache,
  VEHICLE_PAINTS_PATH,
} from "@satd/game";
import { ECommandKind, ESpriteSource } from "@satd/layout";
import { EArchiveEntryKind } from "@satd/models";
import { MODELS_UNREAD } from "../consts/game-message.const.ts";
import { GAME_INDEX_VERSION } from "../consts/game.const.ts";
import { checkBase, findCustomFiles, isCustomPlace, readWhole } from "../custom/files.helper.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { writeCustomFiles } from "../storage/customs.helper.ts";
import { addGameFiles, clearGame, readGameIndex, removeGameFiles, toKeptFile, writeGameFiles } from "../storage/game.helper.ts";
import { describePreview } from "./answer.helper.ts";
import { isArchivePlace, placeFiles, toFolder, toGameFile, toKeptFiles } from "./folder.helper.ts";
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
 * The places of the files that say how a vehicle and a skin of a model preview stand and what colors a vehicle has, which are kept as they are.
 * Nothing of them is checked as they are read: a preview says what it lacks.
 */
const STANCE_PLACES: ReadonlyArray<string> = [HANDLING_PATH, VEHICLE_PAINTS_PATH, ANIMATION_GROUPS_PATH, ANIMATIONS_PATH].map(toPathKey);

/**
 * @description
 * The places of the files that say which model each number is, or name the files that do
 */
const DEFINITION_PLACES: ReadonlySet<string> = new Set([DEFAULT_LIST_PATH, ...DEFAULT_DEFINITION_PATHS, MAP_LIST_PATH, SAMP_DEFINITIONS_PATH, CUSTOM_DEFINITIONS_PATH].map(toPathKey));

/**
 * @description
 * The rectangle of a command that is listed only to name the texture it reads, and paints nothing
 */
const NOWHERE: IRectangle = { left: 0, top: 0, right: 0, bottom: 0 };

/**
 * @description
 * The bytes of a file that is only told of
 */
const NO_BYTES = new Uint8Array(0);

/**
 * @description
 * Tell how much files are together
 *
 * @param files - The files
 * @returns How many there are, and how many bytes they are
 */
function tally(files: ReadonlyArray<IKeptFile>): IGameTally {
  return { files: files.length, bytes: files.reduce((bytes, file) => bytes + file.size, 0) };
}

/**
 * @description
 * Tell which files of a game folder the editor reads and keeps: the widths of the glyphs, the font sheets,
 * the pictures of the buttons, the file of every sprite library the folder has, and the files that say how the model of
 * a preview stands. They are a few megabytes in all. The archives of the models, which are hundreds of times that,
 * are not among them, and neither are the files that say which model each number is, which name one another.
 *
 * @param folder - The game's folder
 * @returns The place of each of those files that the folder has
 */
function findWanted(folder: IGameFolder): Array<string> {
  const places = [FONT_DATA_PATH, FONT_SHEETS_PATH, BUTTONS_PATH, ...listLibraries(folder).map(library => getLibraryPath(library.name))].map(toPathKey);

  return Array.from(new Set([...places, ...STANCE_PLACES])).filter(place => folder.files.has(place));
}

/**
 * @description
 * Tell what the game's folder had of each thing the editor reads when it was read: the files that are kept,
 * and the archives, which are not and may be out of reach by now.
 * An index an earlier version of the editor made says nothing of the archives, and the user is told what to do about it.
 *
 * @param about - The index of what was read of the folder
 * @returns Each thing the editor reads, with the files of it the folder had and the ones it lacked
 */
function survey(about: IGameIndex): ReadonlyArray<IGamePart> {
  const archives = (about.archives ?? []).map(path => ({ place: toPathKey(path), file: { path, size: 0, read: async () => new Uint8Array(0) } }));
  const { parts } = toFolder([...toKeptFiles(about.files), ...archives]);

  return about.archives === null ? parts.map(part => part.part === EGamePart.MODELS ? { ...part, message: MODELS_UNREAD } : part) : parts;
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
 * Let go of what was read for one model that was only looked at, as a user does who goes through many to pick one.
 * What every model goes by stays: the directories of the archives, the definitions, the bounds and the animations.
 *
 * @param before - What was read of the game before
 * @param after - What has been read of it since
 * @returns What was read of the game, without what is of that model alone
 */
function forgetBrowsed(before: IGameCache, after: IGameCache): IGameCache {
  const isOfModel = (place: string): boolean => findArchivePath(place) !== null && (place.endsWith(".dff") || place.endsWith(".txd"));

  return {
    ...after,
    files: new Map(Array.from(after.files).filter(([place]) => before.files.has(place) || !isOfModel(place))),
    dictionaries: new Map(Array.from(after.dictionaries).filter(([place]) => before.dictionaries.has(place) || !isOfModel(place))),
    pictures: before.pictures,
    models: { ...after.models, models: before.models.models, previews: before.models.previews },
  };
}

/**
 * @description
 * List the models and the sprite libraries a document uses as the display list the game package tells by what is to be kept
 *
 * @param models - The numbers of the models
 * @param libraries - The names of the libraries
 * @returns A display list that uses them and nothing else
 */
function toUsedList(models: ReadonlyArray<number>, libraries: ReadonlyArray<string>): IDisplayList {
  const look = { rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] } as const;

  return {
    commands: [
      ...models.map(model => ({ kind: ECommandKind.PREVIEW, textdrawId: "", rectangle: NOWHERE, preview: { model, ...look }, backgroundColor: 0, color: 0 })),
      ...libraries.map(library => ({ kind: ECommandKind.SPRITE, textdrawId: "", rectangle: NOWHERE, name: { library, texture: "", dictionary: library, source: ESpriteSource.FILE }, color: 0 })),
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
 *   The folder is then never needed for them again, and a library that is first named a week later is there.
 *   Each library is checked as it is copied, by reading its headers, so that what the game would refuse is told at once.
 * - The files model previews go by are copied with them: the ones that say which model each number is, and the ones that
 *   say how a model stands, three and a half megabytes in all. The archives the models are in are close to a gigabyte.
 *   They are read in parts, from the user's disk, for as long as the browser has a way to them, and are never copied.
 *   What was taken out of them for a model the document shows is kept, so that the project opens with its previews and no folder.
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
  // The archives the browser has a way to, each under its place in the game's folder.
  let archives: ReadonlyMap<string, IPlacedFile> = new Map();
  // The files of the folder, which grow as those of more models are kept. The folder stays the same one meanwhile:
  // the game package starts anew on another.
  let placed = new Map<string, IGameFile>();
  // The files of the custom models of the project, which are of no game folder, and the numbers of those whose files are not here.
  let customs: ReadonlyMap<string, ISourceFile> = new Map();
  let lost: ReadonlySet<number> = new Set();

  /**
   * @description
   * Start anew on what is read of the game, with nothing but some files and those of the custom models
   *
   * @param files - The files
   * @returns What has been read of the game then
   */
  const startCache = (files: Iterable<readonly [place: string, file: ISourceFile]> = []): IGameCache => ({ ...EMPTY_GAME_CACHE, files: new Map([...files, ...customs]) });

  /**
   * @description
   * Know nothing of the game from now on
   */
  const letGo = (): void => {
    folder = null;
    index = null;
    unkept = null;
    archives = new Map();
    cache = startCache();
  };

  /**
   * @description
   * Take the files the browser keeps as the game's folder from now on, with the archives it has a way to
   *
   * @param about - The index of what is kept
   * @returns The game's folder
   */
  const open = (about: IGameIndex): IGameFolder => {
    const found = toFolder([...toKeptFiles(about.files), ...archives.values()]);

    placed = new Map(found.files);
    folder = { ...found, files: placed };

    return folder;
  };

  /**
   * @description
   * Tell whether the archives of the game can be read now
   *
   * @param about - The index of what was read of the game
   * @returns Whether they can, cannot until the folder is handed over again, or never were there
   */
  const toReach = (about: IGameIndex): TArchiveReach => {
    if (about.archives === null) {
      return EArchiveReach.UNREAD;
    }

    return about.archives.length === 0 ? EArchiveReach.NONE : archives.size === 0 ? EArchiveReach.AWAY : EArchiveReach.AT_HAND;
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
      parts: survey(about),
      // A file that is missing is told with the thing it is a part of, and not once more as a problem.
      problems: [...data.problems, ...sheets.problems, ...about.problems].filter(problem => problem.code !== EGameProblemCode.MISSING_FILE),
      data: data.data,
      isStock: data.isStock,
      sheets: sheets.kind,
      libraries: listLibraries(from),
      archives: toReach(about),
      ...tally(about.files),
      unkept,
    };
  };

  /**
   * @description
   * Read what each model number is, for what a custom model is based on
   *
   * @returns A promise that settles with the definitions, or with null when they are not all known and cannot say what is none
   */
  const readTable = async (): Promise<TNullable<IModelTable>> => {
    if (folder === null) {
      return null;
    }

    const { table, cache: read, problems } = await loadDefinitions(folder, cache);

    cache = read;

    return problems.some(problem => problem.code === EGameProblemCode.MISSING_FILE) ? null : table;
  };

  /**
   * @description
   * Take files of the game out of the browser, and out of what is known of it
   *
   * @param paths - The places of the files in the game's folder
   * @returns A promise that settles with the error that kept them in the browser, or with null
   */
  const drop = async (paths: ReadonlyArray<string>): Promise<TNullable<Error>> => {
    const [error] = await removeGameFiles(paths);

    if (error !== null) {
      return error;
    }

    const gone = new Set(paths);
    const isLeft = ([place]: readonly [string, unknown]): boolean => !gone.has(place);

    index = index === null ? null : { ...index, files: index.files.filter(file => !gone.has(file.path)) };
    paths.forEach(path => placed.delete(path));
    cache = {
      ...cache,
      files: new Map(Array.from(cache.files).filter(isLeft)),
      dictionaries: new Map(Array.from(cache.dictionaries).filter(isLeft)),
      // A model is put together anew from the files it then has.
      models: { ...cache.models, models: new Map() },
    };

    return null;
  };

  /**
   * @description
   * Read something of the game that may need files the browser kept for models, and read it once more without those that turn out
   * to be gone or damaged. The browser keeps a cache, and can lose a part of it without a word. Without its kept file a model is read
   * from the archive it was taken out of, when that is at hand, and is said to need the folder otherwise.
   *
   * @param read - Reads it
   * @param tell - Tells what was wrong with the files it read
   * @returns A promise that settles with what was read
   */
  const readSound = async <T>(read: () => Promise<T>, tell: (result: T) => ReadonlyArray<IGameProblem>): Promise<T> => {
    const result = await read();
    const kept = new Set(index?.files.map(file => file.path).filter(path => findArchivePath(path) !== null));
    const lostFiles = tell(result).flatMap(({ code, path }) => code === EGameProblemCode.UNREADABLE_FILE && path !== null && kept.has(toPathKey(path)) ? [toPathKey(path)] : []);

    return lostFiles.length > 0 && await drop(Array.from(new Set(lostFiles))) === null ? read() : result;
  };

  /**
   * @description
   * Render a model preview from what is at hand of the game
   *
   * @param from - The game's folder
   * @param command - The command of the display list that paints the preview
   * @param about - The index of what was read of the game
   * @returns A promise that settles with the picture or why there is none, and with what has been read of the game
   */
  const render = async (from: IGameFolder, command: IPreviewCommand, about: IGameIndex): Promise<readonly [answer: IPreviewAnswer, read: IGameCache]> => {
    const { model, cache: read } = await readSound(async () => loadModel(from, command.preview.model, cache), ({ problems }) => problems);
    const rendered = await loadPreview(from, command, read);
    const undefinedBy = (rendered.cache.models.definitions?.problems ?? []).filter(({ code }) => code === EGameProblemCode.MISSING_FILE || code === EGameProblemCode.UNREADABLE_FILE);
    const lostLists = undefinedBy.filter(({ code }) => code === EGameProblemCode.UNREADABLE_FILE);

    // The definition files are told with the folder. Here only what the one model lacks counts, and a list that is lost for a model none names.
    const problems = [...model.problems, ...command.preview.vehicleColors.includes(-1) ? model.paintProblems : []];
    const told = model.subject.definition === null ? { ...model, problems: [...lostLists, ...model.problems] } : model;

    const answer = describePreview({
      number: command.preview.model,
      model: told,
      rendered: { ...rendered, problems },
      isDefined: undefinedBy.length === 0,
      isLost: lost.has(command.preview.model),
      reach: toReach(about),
    });
    const unreadable = [...lostLists, ...problems.filter(problem => problem.code === EGameProblemCode.UNREADABLE_FILE)];

    return [unreadable.length === 0 ? answer : { ...answer, unreadable }, rendered.cache];
  };

  return {
    async read(files: ReadonlyArray<IListedFile>, reading: TGameReading, onProgress: (progress: IGameProgress) => void): Promise<IGameRead> {
      const found = findGameFolder(files.map(toGameFile));
      const fresh = placeFiles(found);
      const reached = new Map(fresh.filter(file => isArchivePlace(file.place)).map(file => [file.place, file]));
      const isDefining = fresh.some(file => DEFINITION_PLACES.has(file.place));

      if (findWanted(toFolder(fresh)).length === 0 && reached.size === 0) {
        return { report: null, refused: null, changed: [], added: [] };
      }

      const problems: Array<IGameProblem> = [];
      const before = reading === EGameReading.REFRESH && folder !== null ? index : null;
      let read: IGameCache = EMPTY_GAME_CACHE;
      let changed: ReadonlyArray<string> = [];
      let given = fresh;
      // A file or two handed over by themselves say nothing of the archives, which stay as they were known.
      const isTelling = before === null || reached.size > 0 || isDefining;
      // The files the browser keeps whole. A reading it could not keep left it with none of them.
      let intact: ReadonlyMap<string, ISourceFile> = new Map();

      if (before !== null) {
        // Every file that was kept is read back, to be held against the one the folder has now.
        for (const kept of before.files) {
          read = (await loadGameFile(folder, kept.path, read)).cache;
        }

        intact = unkept === null ? read.files : intact;

        const refreshed = await refreshGameCache(read, toFolder(fresh));
        const renewed = new Set(fresh.map(file => file.place));

        read = { ...EMPTY_GAME_CACHE, files: refreshed.cache.files };
        changed = refreshed.changed;
        problems.push(...refreshed.problems);

        // What the folder no longer has stays as it was kept.
        given = [...fresh, ...toKeptFiles(before.files).filter(file => !renewed.has(file.place)), ...(isTelling ? [] : archives.values())];
      }

      const next = toFolder(given);
      const wanted = findWanted(next);
      const total = wanted.length + (isDefining ? 1 : 0);
      const names = new Map(given.map(file => [file.place, file.file.path]));
      let refused: TNullable<string> = null;
      let isUsable = false;

      for (const [done, place] of wanted.entries()) {
        onProgress({ done, total, path: names.get(place) ?? place });

        if (STANCE_PLACES.includes(place)) {
          const taken = await loadGameFile(next, place, read);

          read = taken.cache;
          problems.push(...taken.problems);
          continue;
        }

        const loaded = place === FONT_DATA_PLACE ? await loadFontData(next, read) : await loadDictionary(next, place, read);

        read = loaded.cache;
        isUsable ||= ("data" in loaded ? loaded.data : loaded.dictionary) !== null;
        refused ??= loaded.problems[0]?.message ?? null;

        // What is wrong with the font sheets is told with the fonts, each time the game is described.
        if (place !== FONT_SHEETS_PLACE && place !== FONT_DATA_PLACE) {
          problems.push(...loaded.problems);
        }
      }

      if (isDefining) {
        onProgress({ done: wanted.length, total, path: MAP_LIST_PATH });

        // The files that say which model each number is name one another, so all that are named are read in one go.
        const defined = await loadDefinitions(next, read);

        read = defined.cache;
        isUsable ||= defined.table.models.size > CLIENT_DEFINITIONS.length;
        problems.push(...defined.problems);
      }

      // Files the game could read none of are no game, and do not take the place of one.
      if (!isUsable) {
        return { report: null, refused, changed: [], added: [] };
      }

      onProgress({ done: total, total, path: null });

      const kept = Array.from(read.files.values(), (file): IKeptFile => ({ path: file.path, name: names.get(file.path) ?? file.path, size: file.size, hash: file.hash }));
      const written = Array.from(read.files.values()).filter(file => intact.get(file.path)?.hash !== file.hash);
      const known = new Set(before?.files.map(file => file.path));
      const added = before === null ? [] : kept.map(file => file.path).filter(path => !known.has(path));
      // A file handed over by itself says nothing of the folder the others came from.
      const root = found.root ?? before?.root ?? null;
      const listed: IGameIndex = {
        version: GAME_INDEX_VERSION,
        root,
        readAt: now(),
        files: kept,
        archives: isTelling ? Array.from(reached.values(), file => file.file.path) : before.archives,
        problems,
      };
      const [error] = await writeGameFiles(listed, written, before === null || unkept !== null);

      index = listed;
      unkept = error?.message ?? null;
      archives = isTelling ? reached : archives;

      if (error === null) {
        // From here on a file is read from where the browser keeps it, the first time something names it.
        folder = open(listed);
        cache = startCache(Array.from(read.files).filter(([place]) => place === FONT_DATA_PLACE || place === FONT_SHEETS_PLACE));
      }
      else {
        // A browser that keeps nothing leaves the files where they were read to, until the window is closed.
        folder = next;
        cache = startCache(read.files);
      }

      return { report: await describe(folder, listed), refused: null, changed, added };
    },

    async attach(files: ReadonlyArray<IListedFile>): Promise<TNullable<IGameReport>> {
      const reached = new Map(placeFiles(findGameFolder(files.map(toGameFile))).filter(file => isArchivePlace(file.place)).map(file => [file.place, file]));

      if (index === null || reached.size === 0) {
        return null;
      }

      archives = reached;

      // What was made of the archives before is let go of with the folder it was of, and what is kept is read from the storage.
      return describe(open(index), index);
    },

    async restore(): Promise<TNullable<IGameReport>> {
      const [error, kept] = await readGameIndex();

      if (error !== null) {
        return null;
      }

      // Another window may have forgotten the game since this one read it.
      if (kept === null) {
        letGo();

        return null;
      }

      index = kept;
      unkept = null;
      archives = new Map();
      cache = startCache();

      return describe(open(kept), kept);
    },

    async forget(): Promise<void> {
      const [error] = await clearGame();

      // Files the browser still keeps are not forgotten, and the game stays known. One that kept none has none to take out.
      if (error !== null && unkept === null) {
        throw error;
      }

      letGo();
    },

    async textures(needs: ITextureNeeds): Promise<ITextureBundle> {
      if (folder === null) {
        return { sheets: [], sprites: [], buttons: [], problems: [] };
      }

      const from = folder;
      const loaded = await readSound(async () => loadTextures(from, toNeedsList(needs), cache), ({ problems }) => problems);

      // What was decoded is handed over, and is not held here as well: it is decoded again if it is ever asked for again.
      cache = { ...loaded.cache, sheets: EMPTY_GAME_CACHE.sheets, pictures: EMPTY_GAME_CACHE.pictures };

      return {
        sheets: Array.from(loaded.textures.sheets),
        sprites: Array.from(loaded.textures.sprites),
        buttons: Array.from(loaded.textures.buttons),
        problems: loaded.problems,
      };
    },

    async preview(command: IPreviewCommand): Promise<IPreviewAnswer> {
      if (folder === null || index === null) {
        return { picture: null, lack: null, reasons: [] };
      }

      const [answer, read] = await render(folder, command, index);

      // The picture is handed over, and is not held here as well. A preview that is turned back is rendered again.
      cache = { ...read, models: { ...read.models, previews: EMPTY_GAME_CACHE.models.previews } };

      return answer;
    },

    async portrait(command: IPreviewCommand, size: number): Promise<TNullable<IThumbnail>> {
      if (folder === null || index === null) {
        return null;
      }

      const before = cache;
      const [{ picture }, read] = await render(folder, command, index);

      cache = forgetBrowsed(before, read);

      return picture === null ? null : toThumbnail(picture, size);
    },

    async keep(models: ReadonlyArray<number>, libraries: ReadonlyArray<string>): Promise<TNullable<string>> {
      if (folder === null || index === null) {
        return null;
      }

      const used = toUsedList(models, libraries);

      cache = (await trimGameCache(folder, [used], cache)).cache;

      const known = new Set(index.files.map(file => file.path));
      const taken = Array.from(cache.files.values()).filter(file => !known.has(file.path) && !isCustomPlace(file.path));

      // A browser that keeps nothing of the game keeps none of this either, which was said when the folder was read.
      if (taken.length === 0 || unkept !== null) {
        return null;
      }

      const [error] = await addGameFiles(taken);

      if (error !== null) {
        return error.message;
      }

      const kept = taken.map(toKeptFile);

      index = { ...index, files: [...index.files, ...kept] };
      toKeptFiles(kept).forEach(({ place, file }) => placed.set(place, file));

      // What an archive gave is read from the storage from here on, if a preview has it read again.
      cache = { ...cache, files: new Map(Array.from(cache.files).filter(([place]) => findArchivePath(place) === null)) };

      return null;
    },

    async unused(models: ReadonlyArray<number>, libraries: ReadonlyArray<string>): Promise<TNullable<ReadonlyArray<IKeptFile>>> {
      if (folder === null || index === null || await readTable() === null) {
        return null;
      }

      // The game package tells which files it would let go of by where they are kept, and is asked about all of them. None of them is read.
      const kept = index.files.filter(file => findArchivePath(file.path) !== null);
      const listed = kept.map(file => [file.path, { path: file.path, size: file.size, hash: file.hash, bytes: NO_BYTES }] as const);
      const { cache: { files: left } } = await trimGameCache(folder, [toUsedList(models, libraries)], { ...cache, files: new Map([...cache.files, ...listed]) });

      return kept.filter(file => !left.has(file.path));
    },

    async drop(paths: ReadonlyArray<string>): Promise<IGameTally> {
      const error = await drop(paths);

      if (error !== null) {
        throw error;
      }

      return tally(index?.files ?? []);
    },

    async customs(entries: ReadonlyArray<ICustomEntry>): Promise<ReadonlyArray<ICustomStatus>> {
      const files = new Map<string, ISourceFile>();
      const missing = new Set<number>();

      for (const entry of entries) {
        const found = await findCustomFiles(entry, customs);

        if (found === null) {
          missing.add(entry.model);
        }

        found?.forEach(file => files.set(file.path, file));
      }

      // A number that comes to be a custom model now may have been read before, as the placeholder of a number that is none.
      cache = [...listCustomModels(cache), ...entries].reduce((read, custom) => removeCustomModel(custom.model, read), cache);
      customs = files;
      lost = missing;
      cache = { ...cache, files: new Map([...cache.files, ...files]), models: { ...cache.models, definitions: null } };

      const table = await readTable();

      return entries.map(entry => ({
        model: entry.model,
        isMissing: missing.has(entry.model),
        problem: missing.has(entry.model) ? null : checkBase(entry, table),
      }));
    },

    async takeCustom(custom: ICustomModel, shape: ICustomGiven, textures: ICustomGiven): Promise<ICustomTaking> {
      const files = { model: await readWhole(shape.file), dictionary: await readWhole(textures.file) };
      const taken = addCustomModel(custom, files, cache);

      if (taken.problems.length > 0) {
        return { entry: null, problems: taken.problems.map(problem => problem.message) };
      }

      const problem = checkBase(custom, await readTable());

      if (problem !== null) {
        return { entry: null, problems: [problem] };
      }

      const placedFiles = [EArchiveEntryKind.MODEL, EArchiveEntryKind.DICTIONARY].map(kind => taken.cache.files.get(toCustomPlace(custom, kind)));
      const [model, dictionary] = placedFiles;

      if (model === undefined || dictionary === undefined) {
        return { entry: null, problems: ["The files could not be taken in."] };
      }

      const [error] = await writeCustomFiles(new Map([[model.hash, model.bytes], [dictionary.hash, dictionary.bytes]]));

      cache = taken.cache;
      customs = new Map([...Array.from(customs).filter(([place]) => !isCustomPlace(place, custom.model)), [model.path, model], [dictionary.path, dictionary]]);
      lost = new Set(Array.from(lost).filter(number => number !== custom.model));

      return {
        entry: {
          ...custom,
          shape: { name: shape.name, size: model.size, hash: model.hash },
          textures: { name: textures.name, size: dictionary.size, hash: dictionary.hash },
        },
        problems: error === null ? [] : [`Its files could not be kept. ${error.message} They are known until this window is closed.`],
      };
    },

    async names(): Promise<IModelNames> {
      if (folder === null) {
        return { ids: new Int32Array(0), names: "" };
      }

      const { table, cache: read } = await loadDefinitions(folder, cache);
      const definitions = Array.from(table.models.values());

      cache = read;

      return { ids: Int32Array.from(definitions, definition => definition.id), names: definitions.map(definition => definition.modelName).join("\n") };
    },

    // The dictionary of a custom model can be looked into with no game known, and so can the pictures of it.
    async library(library: string): Promise<ILibraryListing> {
      const loaded = await loadLibrary(folder, library, cache);

      cache = loaded.cache;

      return { textures: loaded.textures, problems: loaded.problems };
    },

    async thumbnail(library: string, texture: string, size: number): Promise<TNullable<IThumbnail>> {
      const loaded = await loadSprite(folder, library, texture, cache);

      // The file and its headers are kept for the next texture of the library, and the picture at full size is not.
      cache = { ...loaded.cache, pictures: cache.pictures };

      return loaded.picture === null ? null : toThumbnail(loaded.picture, size);
    },
  };
}
