import type { TNullable } from "@eoussama/core";
import type { IArchiveEntry, ICollisionBounds, TModelDefinition } from "@satd/models";
import type { IModelTable } from "@satd/preview";

import type { IGameBounds, IGameCache, IGameFolder, IGameProblem, ILoadedBounds } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { cutCollisionFile, EArchiveEntryKind, parseCollisionFile, readArchiveEntry } from "@satd/models";
import { toNameKey } from "@satd/preview";

import { BOUNDS_NAME, CLIENT_ARCHIVE_PATHS, COLLISION_ARCHIVE_PATHS } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { loadArchive, toEntryPlace } from "./archive.helper.ts";
import { hasGameFile, loadGameFile, toSourceFile } from "./file.helper.ts";
import { toPathKey } from "./path.helper.ts";



/**
 * @description
 * What an archive with no collision files gives, and one that is not at hand
 */
const NO_BOUNDS: IGameBounds = { models: new Map(), problems: [] };

/**
 * @description
 * Read a collision file, or what was cut from several, into the bounds of its models by name
 *
 * @param bytes - The bytes of the file, which were checked as they were cut
 * @returns The bounds under the names of their models, those of one name in the order of the file
 */
function indexBounds(bytes: Uint8Array): ReadonlyMap<string, ReadonlyArray<ICollisionBounds>> {
  const [, models] = parseCollisionFile(bytes);
  const index = new Map<string, Array<ICollisionBounds>>();

  for (const bounds of models ?? []) {
    const key = toNameKey(bounds.name);
    const named = index.get(key) ?? [];

    named.push(bounds);
    index.set(key, named);
  }

  return index;
}

/**
 * @description
 * Put byte sequences one after the other
 *
 * @param parts - The sequences, in order
 * @returns One sequence that holds them all
 */
function joinBytes(parts: ReadonlyArray<Uint8Array>): Uint8Array {
  const bytes = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;

  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }

  return bytes;
}

/**
 * @description
 * List the collision files the game reads from an archive: those whose name no archive before it has.
 * The game keeps one collision file for a name, that of the first archive.
 *
 * @param path - The place of the archive in the game's folder
 * @param cache - What was read of the game, with the directory of the archive and of those before it
 * @returns The entries, in the order of the archive
 */
function listCollisionEntries(path: string, cache: IGameCache): ReadonlyArray<IArchiveEntry> {
  const { archives } = cache.models;
  const before = CLIENT_ARCHIVE_PATHS.slice(0, CLIENT_ARCHIVE_PATHS.indexOf(path)).map(other => archives.get(toPathKey(other)));
  const entries = Array.from(archives.get(toPathKey(path))?.entries ?? []);

  return entries.filter(([key, entry]) => entry.kind === EArchiveEntryKind.COLLISION && !before.some(archive => archive?.entries.has(key))).map(([, entry]) => entry);
}

/**
 * @description
 * Read the bounds of every collision model of an archive. A collision file holds those of a part of the map,
 * and nothing says which one a model is in, so all of the archive's are read, once: one file at a time, of which
 * the 72 bytes that hold the bounds of each model are kept and the rest is let go of. They are kept as one file
 * of the archive, so that no collision file is read on a later visit either. When a collision file could not be had,
 * what the others hold is kept for this visit alone: nothing would tell on a later one that something is missing.
 * See "How the bounds are found" in docs/models.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param path - The place of the archive in the game's folder
 * @param cache - What was read of the game before
 * @returns What was read of the game, with the bounds of the archive
 */
export async function loadArchiveBounds(folder: TNullable<IGameFolder>, path: string, cache: IGameCache): Promise<IGameCache> {
  const place = toPathKey(path);

  if (cache.models.bounds.has(place)) {
    return cache;
  }

  const keep = (from: IGameCache, bounds: IGameBounds): IGameCache => ({ ...from, models: { ...from.models, bounds: new Map(from.models.bounds).set(place, bounds) } });
  const boundsPlace = toEntryPlace(path, BOUNDS_NAME, EArchiveEntryKind.COLLISION);

  if (hasGameFile(folder, boundsPlace, cache)) {
    const { file, cache: read, problems } = await loadGameFile(folder, boundsPlace, cache);

    return keep(read, { models: isNil(file) ? new Map() : indexBounds(file.bytes), problems });
  }

  const archive = folder?.files.get(place);
  let read = cache;

  for (const other of CLIENT_ARCHIVE_PATHS.slice(0, CLIENT_ARCHIVE_PATHS.indexOf(path) + 1)) {
    read = (await loadArchive(folder, other, read)).cache;
  }

  const entries = listCollisionEntries(path, read);

  if (isNil(archive) || entries.length === 0) {
    const problem = read.models.archives.get(place)?.problem;

    return keep(read, isNil(problem) ? NO_BOUNDS : { ...NO_BOUNDS, problems: [problem] });
  }

  const heads: Array<Uint8Array> = [];
  const problems: Array<IGameProblem> = [];

  for (const entry of entries) {
    const [readError, bytes] = await readArchiveEntry(archive, entry);
    const [error, head] = readError === null ? cutCollisionFile(bytes) : [readError, null];

    if (error === null) {
      heads.push(head);
    }
    else {
      const code = readError === null ? EGameProblemCode.INVALID_COLLISION : EGameProblemCode.UNREADABLE_FILE;

      problems.push({ code, path, message: `${entry.name}.${entry.kind} of ${path} could not be read. ${error.message}. An object whose collision it holds can stand nearer than it does in the game.` });
    }
  }

  const file = toSourceFile(boundsPlace, joinBytes(heads));
  const isWhole = !problems.some(({ code }) => code === EGameProblemCode.UNREADABLE_FILE);

  return keep(isWhole ? { ...read, files: new Map(read.files).set(file.path, file) } : read, { models: indexBounds(file.bytes), problems });
}

/**
 * @description
 * Find the bounds of the collision model of an object, which say how far away its preview stands.
 * The game gives a collision model to the object whose number it carries if that object has its name, and to one
 * of its name otherwise, and an object keeps the last it is given. So the archives are looked in from the last
 * the game reads to the first, and one that comes before is only read when the ones after it have none for the object.
 * An object can have none, and that is no problem unless an archive that may hold it is not at hand.
 * See "Collision bounds" in docs/models.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param definition - The definition of the object
 * @param table - What each model number is
 * @param cache - What was read of the game before
 * @returns The bounds, what has been read of the game, and what could not be read
 */
export async function loadBounds(folder: TNullable<IGameFolder>, definition: TModelDefinition, table: IModelTable, cache: IGameCache): Promise<ILoadedBounds> {
  const { id, modelName } = definition;
  const key = toNameKey(modelName);
  const problems: Array<IGameProblem> = [];
  let read = cache;

  // The number a collision model carries names another object of the same name: the model is that one's.
  const isTwin = (model: number): boolean => model !== id && toNameKey(table.models.get(model)?.modelName ?? "") === key;

  for (const path of CLIENT_ARCHIVE_PATHS.toReversed()) {
    read = await loadArchiveBounds(folder, path, read);

    const { models, problems: reasons } = read.models.bounds.get(toPathKey(path)) ?? NO_BOUNDS;
    const bounds = models.get(key)?.findLast(({ modelId }) => !isTwin(modelId));

    if (isDefined(bounds)) {
      return { bounds, cache: read, problems: [] };
    }

    problems.push(...reasons);
  }

  const lacking = COLLISION_ARCHIVE_PATHS.filter(path => folder?.files.has(toPathKey(path)) !== true && !read.files.has(toEntryPlace(path, BOUNDS_NAME, EArchiveEntryKind.COLLISION)));

  if (lacking.length > 0) {
    problems.push({ code: EGameProblemCode.MISSING_FILE, path: lacking[0] ?? null, message: `The collision of ${modelName} was not found, and ${lacking.join(", ")} could not be looked in. It can stand nearer than it does in the game.` });
  }

  return { bounds: null, cache: read, problems };
}
