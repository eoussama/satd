import type { TNullable } from "@eoussama/core";
import type { IArchive, IArchiveEntry, TArchiveEntryKind } from "@satd/models";

import type { IGameArchive, IGameCache, IGameFolder, IGameProblem, ILoadedArchive, ILoadedFile } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { t } from "@satd/language";
import { EModelFileErrorCode, readArchive, readArchiveEntry } from "@satd/models";
import { toNameKey } from "@satd/preview";

import { CLIENT_ARCHIVE_PATHS, CUSTOM_DEFINITIONS_PATH, DEFAULT_LIST_PATH, EMPTY_GAME_CACHE, EMPTY_GAME_MODELS, SAMP_DEFINITIONS_PATH } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { hasGameFile, loadGameFile, toSourceFile } from "./file.helper.ts";
import { toPathKey } from "./path.helper.ts";



/**
 * @description
 * The archive most models are in, which is the file a problem names when no archive has what was looked for
 */
const MAIN_ARCHIVE_PATH = "models/gta3.img";

/**
 * @description
 * The files that say what model numbers are and that a game can do without, so that nothing tells that they were not kept
 */
const OPTIONAL_DEFINITION_PATHS: ReadonlyArray<string> = [DEFAULT_LIST_PATH, SAMP_DEFINITIONS_PATH, CUSTOM_DEFINITIONS_PATH];

/**
 * @description
 * An archive the game's folder does not have, which holds nothing. That it is missing is told with the folder's parts.
 */
const NO_ARCHIVE: IGameArchive = { entries: new Map(), problem: null };

/**
 * @description
 * Give the key a file of an archive is found by: its name with the letters a to z in capitals, a dot and its extension
 *
 * @param name - The name of the file, without its extension
 * @param kind - What the file is
 * @returns The key
 */
function toEntryKey(name: string, kind: TArchiveEntryKind): string {
  return `${toNameKey(name)}.${kind}`;
}

/**
 * @description
 * Put the files of an archive under their names. Of two files of one name the first is kept, as the game keeps it.
 *
 * @param archive - The archive, as its directory lists it
 * @returns The archive, with its files by name
 */
function indexArchive(archive: IArchive): IGameArchive {
  const entries = new Map<string, IArchiveEntry>();

  for (const entry of archive.entries) {
    const key = toEntryKey(entry.name, entry.kind);

    if (!entries.has(key)) {
      entries.set(key, entry);
    }
  }

  return { entries, problem: null };
}

/**
 * @description
 * Start anew on what was made of a game for its previews when it is read from another folder than before.
 * Where a file lies in an archive is of that one archive, so nothing of it holds for another.
 * What was made with no folder at hand is of the files that were kept, and those are not read again
 * from the folder that then comes. So the previews that lacked nothing stay, and the others get another try.
 * A folder that brings definition files which were not kept, as one with SA-MP does after one without it,
 * says anew what the model numbers are, and nothing stays.
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param cache - What was read of the game before
 * @returns What was read of the game, with nothing made of another folder
 */
export function bindModels(folder: TNullable<IGameFolder>, cache: IGameCache): IGameCache {
  const { models } = cache;

  if (models.folder === folder) {
    return cache;
  }

  const isExtended = OPTIONAL_DEFINITION_PATHS.some(path => hasGameFile(folder, path, cache) && !cache.files.has(toPathKey(path)));

  if (isDefined(models.folder) || models.definitions?.problems.length !== 0 || isExtended) {
    return { ...cache, models: { ...EMPTY_GAME_MODELS, folder } };
  }

  const whole = new Map(Array.from(models.models).filter(([, { problems, paintProblems }]) => problems.length + paintProblems.length === 0));

  return {
    ...cache,
    models: {
      ...EMPTY_GAME_MODELS,
      folder,
      definitions: models.definitions,
      vehicleTextures: models.vehicleTextures,
      models: whole,
      previews: new Map(Array.from(models.previews).filter(([, { model }]) => whole.has(model))),
    },
  };
}

/**
 * @description
 * Read what an archive of the game holds: its directory, and nothing of its files. It is read once.
 * An archive can be close to a gigabyte, and its directory is a few hundred thousand bytes.
 * An archive the folder does not have holds nothing. One that cannot be read holds nothing either,
 * and is not tried again: what is wrong with it is kept with it.
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param path - The place of the archive in the game's folder
 * @param cache - What was read of the game before, nothing when left out
 * @returns The archive, what has been read of the game, and what is wrong with the archive if anything is
 */
export async function loadArchive(folder: TNullable<IGameFolder>, path: string, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedArchive> {
  const bound = bindModels(folder, cache);
  const place = toPathKey(path);
  const kept = bound.models.archives.get(place);
  const file = folder?.files.get(place);

  if (isDefined(kept) || isNil(file)) {
    const archive = kept ?? NO_ARCHIVE;

    return { archive, cache: bound, problems: isNil(archive.problem) ? [] : [archive.problem] };
  }

  const [error, listed] = await readArchive(file);
  const archive: IGameArchive = error === null
    ? indexArchive(listed)
    : {
        entries: new Map(),
        problem: {
          code: error.code === EModelFileErrorCode.READ_FAILED ? EGameProblemCode.UNREADABLE_FILE : EGameProblemCode.INVALID_ARCHIVE,
          path,
          message: t("game.pathIsNotAnArchiveTheGame", { path, message: error.message }),
        },
      };

  return {
    archive,
    cache: { ...bound, models: { ...bound.models, archives: new Map(bound.models.archives).set(place, archive) } },
    problems: isNil(archive.problem) ? [] : [archive.problem],
  };
}

/**
 * @description
 * Give the place a file of an archive is kept under, as if the archive were a folder
 *
 * @param path - The place of the archive in the game's folder
 * @param name - The name of the file, without its extension
 * @param kind - What the file is
 * @returns The place, in the form paths are compared in
 */
export function toEntryPlace(path: string, name: string, kind: TArchiveEntryKind): string {
  return toPathKey(`${path}/${name}.${kind}`);
}

/**
 * @description
 * Find the archive a kept file was taken out of, by the place it is kept under
 *
 * @param place - The place of the file, in the form paths are compared in
 * @returns The place of the archive in the game's folder, or null for a file that is of none
 */
export function findArchivePath(place: string): TNullable<string> {
  return CLIENT_ARCHIVE_PATHS.find(path => place.startsWith(`${toPathKey(path)}/`)) ?? null;
}

/**
 * @description
 * Take one file out of an archive of the game: the bytes its entry names, and no others.
 * They are kept under the place of the file in the archive.
 *
 * @param folder - The game's folder
 * @param path - The place of the archive in the game's folder
 * @param entry - The entry of the file
 * @param cache - What was read of the game before
 * @returns The file, what has been read of the game with it, and what kept it from being read if anything did
 */
export async function loadArchiveEntry(folder: TNullable<IGameFolder>, path: string, entry: IArchiveEntry, cache: IGameCache): Promise<ILoadedFile> {
  const place = toEntryPlace(path, entry.name, entry.kind);
  const archive = folder?.files.get(toPathKey(path));
  const [error, bytes] = isNil(archive) ? [null, null] : await readArchiveEntry(archive, entry);

  if (isNil(bytes)) {
    const message = t("game.nameCouldNotBeReadFromPath", { name: `${entry.name}.${entry.kind}`, path, reason: isNil(error) ? t("game.theGameFolderDoesNotHaveThe") : error.message });

    return { file: null, cache, problems: [{ code: EGameProblemCode.UNREADABLE_FILE, path, message }] };
  }

  const file = toSourceFile(place, bytes);

  return { file, cache: { ...cache, files: new Map(cache.files).set(place, file) }, problems: [] };
}

/**
 * @description
 * Read a file the game keeps in its archives, such as a model or a texture dictionary, by its name.
 * The archives are looked in one after the other, in the order the client has the game read them, and the first
 * that has a file of the name is the one it is taken from. A file that was taken out before is not read again,
 * and is found without its archive, which is how a project opens with no folder at hand.
 * No archive is read whole: its directory once, and then the bytes of the one file.
 * A folder can also hold a file of an archive on its own, under the place it is kept under: that is what a folder
 * made of kept files does, for a caller that reads each of them only when it is needed.
 * See "How a file is found" in docs/models.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param name - The name of the file, without its extension, in any case
 * @param kind - What the file is
 * @param cache - What was read of the game before, nothing when left out
 * @returns The file, what has been read of the game with it, and what kept it from being read if anything did
 */
export async function loadArchiveFile(folder: TNullable<IGameFolder>, name: string, kind: TArchiveEntryKind, cache: IGameCache = EMPTY_GAME_CACHE): Promise<ILoadedFile> {
  const problems: Array<IGameProblem> = [];
  let read = cache;

  for (const path of CLIENT_ARCHIVE_PATHS) {
    const place = toEntryPlace(path, name, kind);

    if (hasGameFile(folder, place, read)) {
      return loadGameFile(folder, place, read);
    }

    const loaded = await loadArchive(folder, path, read);
    const entry = loaded.archive.entries.get(toEntryKey(name, kind));

    read = loaded.cache;
    problems.push(...loaded.problems);

    if (isDefined(entry)) {
      return loadArchiveEntry(folder, path, entry, read);
    }
  }

  const message = isNil(folder)
    ? t("game.nameKindWasNotKeptAndThere", { name, kind })
    : t("game.nameKindIsInNoneOfThe", { name, kind });

  return { file: null, cache: read, problems: [...problems, { code: EGameProblemCode.MISSING_FILE, path: MAIN_ARCHIVE_PATH, message }] };
}
