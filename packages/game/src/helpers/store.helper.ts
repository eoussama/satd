import type { TNullable } from "@eoussama/core";
import type { IDisplayList } from "@satd/layout";

import type { IGameCache, IGameFolder, IGameLoad, IGameProblem, ILoadedFile, IRefreshedGame, ISourceFile, IStoredGame } from "../types/index.ts";

import { isDefined, isNil, isObject } from "@eoussama/core";
import { MAX_SPRITE_LIBRARY_LENGTH } from "@satd/model";
import { EArchiveEntryKind } from "@satd/models";
import { listPreviewFiles, resolvePreview } from "@satd/preview";

import { BOUNDS_NAME, CLIENT_ARCHIVE_PATHS, EMPTY_GAME_CACHE, EMPTY_GAME_MODELS, FONT_SHEETS_PATH, GAME_STORE_VERSION } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { bindModels, findArchivePath, loadArchiveFile, toEntryPlace } from "./archive.helper.ts";
import { loadArchiveBounds } from "./bounds.helper.ts";
import { loadDefinitions } from "./definitions.helper.ts";
import { loadGameFile } from "./file.helper.ts";
import { hashBytes } from "./hash.helper.ts";
import { toPathKey } from "./path.helper.ts";
import { listPreviews } from "./preview.helper.ts";
import { getScreenNeeds } from "./screen.helper.ts";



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
 * Let go of what was taken out of the archives of a game for models that no screen shows any more: their model files
 * and their dictionaries. It is for a caller to do before what was read is stored, and when a user has looked
 * through many models to pick one. The files every preview goes by stay, which are the definition files,
 * the bounds of the collision models and the like, and so do the custom models.
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param lists - The display lists of the screens that are left
 * @param cache - What was read of the game before
 * @returns What has been read of the game, without the files of any other model
 */
export async function trimGameCache(folder: TNullable<IGameFolder>, lists: ReadonlyArray<IDisplayList>, cache: IGameCache): Promise<IGameLoad> {
  const { table, cache: read, problems } = await loadDefinitions(folder, cache);
  const shown = new Set(lists.flatMap(listPreviews).map(({ preview }) => preview.model));
  const files = Array.from(shown, model => listPreviewFiles(resolvePreview(model, table), table)).filter(isDefined);
  const libraries = lists.flatMap(list => getScreenNeeds(list).libraries).map(library => library.slice(0, MAX_SPRITE_LIBRARY_LENGTH));
  const names = [...files.map(file => [file.modelName, EArchiveEntryKind.MODEL] as const), ...[...files.flatMap(file => file.dictionaryNames), ...libraries].map(name => [name, EArchiveEntryKind.DICTIONARY] as const)];
  const wanted = new Set(CLIENT_ARCHIVE_PATHS.flatMap(path => names.map(([name, kind]) => toEntryPlace(path, name, kind))));
  const isLeft = ([place]: readonly [string, unknown]): boolean => {
    const isOfModel = place.endsWith(`.${EArchiveEntryKind.MODEL}`) || place.endsWith(`.${EArchiveEntryKind.DICTIONARY}`);

    return wanted.has(place) || !isOfModel || isNil(findArchivePath(place));
  };

  return {
    cache: {
      ...read,
      files: new Map(Array.from(read.files).filter(isLeft)),
      dictionaries: new Map(Array.from(read.dictionaries).filter(isLeft)),
      pictures: new Map(Array.from(read.pictures).filter(isLeft)),
      // A model whose files are gone is read again when it is shown again, which is what puts its files back.
      models: { ...read.models, models: new Map(Array.from(read.models.models).filter(([model]) => shown.has(model))) },
    },
    problems,
  };
}

/**
 * @description
 * Read a file again that was taken out of an archive before, from where the game's folder has it now
 *
 * @param folder - The game's folder
 * @param place - The place the file is kept under
 * @param path - The place of the archive it was taken out of
 * @param cache - What was read of the folder, which holds nothing that was kept
 * @returns The file as the folder has it now, or null, and what has been read of the folder
 */
async function reloadArchiveFile(folder: IGameFolder, place: string, path: string, cache: IGameCache): Promise<ILoadedFile> {
  if (place === toEntryPlace(path, BOUNDS_NAME, EArchiveEntryKind.COLLISION)) {
    const read = await loadArchiveBounds(folder, path, cache);

    return { file: read.files.get(place) ?? null, cache: read, problems: read.models.bounds.get(toPathKey(path))?.problems ?? [] };
  }

  const name = place.slice(toPathKey(path).length + 1);
  const dot = name.lastIndexOf(".");
  const kind = Object.values(EArchiveEntryKind).find(candidate => candidate === name.slice(dot + 1));

  return isNil(kind) ? { file: null, cache, problems: [] } : loadArchiveFile(folder, name.slice(0, dot), kind, cache);
}

/**
 * @description
 * Hold the files that were kept of a game against the game's folder, when the user gives the folder again.
 * Each file that was kept and that the folder has is read, and its hash is compared with the one that was kept.
 * A file the folder holds with other bytes takes the place of the kept one, and whatever was made of the kept
 * one is forgotten, to be made again from the new bytes when it is next needed.
 * A file the folder does not have stays as it was kept, and so does one that cannot be read, which gives a problem.
 * A file that was taken out of an archive is held against what the archives of the folder have for its name now:
 * the directories are read, and the entry of the file. The bounds of an archive are read from its collision files again.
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
  let fresh: IGameCache = { ...EMPTY_GAME_CACHE, models: { ...EMPTY_GAME_MODELS, folder } };

  for (const [place, kept] of cache.files) {
    const archive = findArchivePath(place);
    const hasArchive = isDefined(archive) && folder.files.has(toPathKey(archive));
    const loaded = folder.files.has(place) ? await loadGameFile(folder, place) : hasArchive ? await reloadArchiveFile(folder, place, archive, fresh) : { file: null, cache: fresh, problems: [] };
    const { file } = loaded;

    problems.push(...loaded.problems);
    fresh = hasArchive ? loaded.cache : fresh;

    if (!isNil(file) && (file.hash !== kept.hash || file.path !== place)) {
      files.delete(place);
      files.set(file.path, file);
      dictionaries.delete(place);
      pictures.delete(place);
      changed.push(file.path);
    }
  }

  const { archives } = fresh.models;

  if (changed.length === 0) {
    return { cache: archives.size === 0 ? cache : { ...cache, models: { ...bindModels(folder, cache).models, archives } }, changed, problems };
  }

  return {
    cache: { files, dictionaries, sheets: changed.includes(FONT_SHEETS_PLACE) ? new Map() : cache.sheets, pictures, models: { ...EMPTY_GAME_MODELS, folder, archives } },
    changed,
    problems,
  };
}
