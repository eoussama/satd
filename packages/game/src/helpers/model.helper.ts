import type { TNullable } from "@eoussama/core";
import type { IAnimationTrack, IClump, ICollisionBounds, IVehicleHandling, TModelDefinition } from "@satd/models";
import type { IModelTable, IModelTexture, IPreviewSubject } from "@satd/preview";

import type { ICustomModel, IGameCache, IGameFolder, IGameModel, IGameProblem, ILoadedDictionary, ILoadedFile, ILoadedModel } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { VEHICLE_COLORS } from "@satd/catalog";
import { toChannels } from "@satd/model";
import { EArchiveEntryKind, EModelKind, findHandling, parseClump, parseHandlingFile, parseVehicleColors } from "@satd/models";
import { findCustomSphere, listPreviewFiles, resolvePreview, toModelTextures, toNameKey, VEHICLE_DICTIONARY } from "@satd/preview";

import { EMPTY_DICTIONARIES, GAME_DICTIONARIES, HANDLING_PATH, MAX_KEPT_MODELS, NO_MODEL, VEHICLE_PAINTS_PATH } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { loadIdleAnimation } from "./animation.helper.ts";
import { loadArchiveFile } from "./archive.helper.ts";
import { loadBounds } from "./bounds.helper.ts";
import { findCustomModel, toCustomPlace } from "./custom.helper.ts";
import { loadDefinitions } from "./definitions.helper.ts";
import { loadDictionary } from "./dictionary.helper.ts";
import { loadGameFile } from "./file.helper.ts";



/**
 * @description
 * The colors of the client's own table, which a color number of a vehicle is a place in
 */
const PALETTE = VEHICLE_COLORS.map(toChannels);

/**
 * @description
 * What was read of a part of a model, with what has been read of the game and what could not be
 */
interface IRead<T> {

  /**
   * @description
   * What was read, or null
   */
  readonly value: T;

  /**
   * @description
   * What has been read of the game
   */
  readonly cache: IGameCache;

  /**
   * @description
   * What could not be read
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What a preview takes that only models of one kind have
 */
interface IParticulars {

  /**
   * @description
   * The bounds of the collision model of an object
   */
  readonly bounds: TNullable<ICollisionBounds>;

  /**
   * @description
   * The line of a vehicle in the handling file
   */
  readonly handling: TNullable<IVehicleHandling>;

  /**
   * @description
   * The idle animation of a skin
   */
  readonly animation: TNullable<ReadonlyArray<IAnimationTrack>>;

  /**
   * @description
   * The four color numbers the game gives a vehicle
   */
  readonly paint: TNullable<Uint8Array>;

  /**
   * @description
   * What kept those numbers from being read
   */
  readonly paintProblems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What a model has none of the particulars of
 */
const NO_PARTICULARS: IParticulars = { bounds: null, handling: null, animation: null, paint: null, paintProblems: [] };

/**
 * @description
 * Read the model file of a model: that of a custom model where it is kept, and any other from the archives
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param definition - The definition of the model
 * @param custom - The custom model, or null for a model of the game or of SA-MP
 * @param cache - What was read of the game before
 * @returns The model file read, or null with what kept it from being read
 */
async function readClump(folder: TNullable<IGameFolder>, definition: TModelDefinition, custom: TNullable<ICustomModel>, cache: IGameCache): Promise<IRead<TNullable<IClump>>> {
  const { id, modelName } = definition;

  if (toNameKey(modelName) === toNameKey(NO_MODEL)) {
    const message = `Model ${id} has no model file. The game puts the player together from body parts and clothes, which the editor does not.`;

    return { value: null, cache, problems: [{ code: EGameProblemCode.MISSING_FILE, path: null, message }] };
  }

  const loaded: ILoadedFile = isDefined(custom)
    ? await loadGameFile(folder, toCustomPlace(custom, EArchiveEntryKind.MODEL), cache)
    : await loadArchiveFile(folder, modelName, EArchiveEntryKind.MODEL, cache);

  if (isNil(loaded.file)) {
    return { value: null, cache: loaded.cache, problems: loaded.problems };
  }

  const [error, clump] = parseClump(loaded.file.bytes);

  return error === null
    ? { value: clump, cache: loaded.cache, problems: [] }
    : { value: null, cache: loaded.cache, problems: [{ code: EGameProblemCode.INVALID_MODEL, path: loaded.file.path, message: `${loaded.file.path} is not a model the game reads. ${error.message}.` }] };
}

/**
 * @description
 * Read a texture dictionary a model takes its textures from: one of those the game makes from a file of its folder,
 * that of a custom model where it is kept, and any other from the archives.
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param name - The name of the dictionary
 * @param custom - The custom model, or null for a model of the game or of SA-MP
 * @param cache - What was read of the game before
 * @returns The dictionary, or null with what kept it from being read
 */
async function readDictionary(folder: TNullable<IGameFolder>, name: string, custom: TNullable<ICustomModel>, cache: IGameCache): Promise<ILoadedDictionary> {
  const path = isDefined(custom) ? toCustomPlace(custom, EArchiveEntryKind.DICTIONARY) : GAME_DICTIONARIES.get(name.toLowerCase());

  if (isDefined(path)) {
    return loadDictionary(folder, path, cache);
  }

  if (EMPTY_DICTIONARIES.has(name.toLowerCase())) {
    return { dictionary: null, cache, problems: [] };
  }

  const loaded = await loadArchiveFile(folder, name, EArchiveEntryKind.DICTIONARY, cache);

  return isNil(loaded.file)
    ? { dictionary: null, cache: loaded.cache, problems: loaded.problems }
    : loadDictionary(folder, loaded.file.path, loaded.cache);
}

/**
 * @description
 * Read the textures of a model, dictionary by dictionary in the order the game looks in them.
 * A vehicle can name any texture of its two dictionaries in several ways, so all of them are decoded, and those
 * all vehicles share are decoded once. The dictionary of an object of the map can hold the textures of many,
 * so of anything but a vehicle only the textures its materials name are decoded.
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param names - The names of the dictionaries
 * @param clump - The model file, or null for a vehicle
 * @param custom - The custom model, or null for a model of the game or of SA-MP
 * @param cache - What was read of the game before
 * @returns The textures of each dictionary, none for one that could not be read
 */
async function readTextures(folder: TNullable<IGameFolder>, names: ReadonlyArray<string>, clump: TNullable<IClump>, custom: TNullable<ICustomModel>, cache: IGameCache): Promise<IRead<ReadonlyArray<ReadonlyArray<IModelTexture>>>> {
  const wanted = isNil(clump) ? null : new Set(clump.geometries.flatMap(geometry => geometry.materials).map(material => toNameKey(material.texture?.name ?? "")));
  const value: Array<ReadonlyArray<IModelTexture>> = [];
  const problems: Array<IGameProblem> = [];
  let read = cache;

  for (const name of names) {
    const isShared = name === VEHICLE_DICTIONARY;
    const shared = isShared ? read.models.vehicleTextures : null;

    if (isDefined(shared)) {
      value.push(shared);
      continue;
    }

    const loaded = await readDictionary(folder, name, custom, read);
    const { dictionary } = loaded;
    const textures = isNil(dictionary) ? [] : toModelTextures(isNil(wanted) ? dictionary : { ...dictionary, textures: dictionary.textures.filter(texture => wanted.has(toNameKey(texture.name))) });

    value.push(textures);
    problems.push(...loaded.problems);
    read = isShared && isNil(wanted) && isDefined(dictionary) ? { ...loaded.cache, models: { ...loaded.cache.models, vehicleTextures: textures } } : loaded.cache;
  }

  return { value, cache: read, problems };
}

/**
 * @description
 * Read the line of a vehicle in the handling file of the game
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param name - The handling name of the vehicle
 * @param cache - What was read of the game before
 * @returns The line, or null when the file could not be read or has none for the vehicle
 */
async function readHandling(folder: TNullable<IGameFolder>, name: string, cache: IGameCache): Promise<IRead<TNullable<IVehicleHandling>>> {
  const loaded = await loadGameFile(folder, HANDLING_PATH, cache);

  return { value: isNil(loaded.file) ? null : findHandling(parseHandlingFile(loaded.file.bytes), name), cache: loaded.cache, problems: loaded.problems };
}

/**
 * @description
 * Read the four color numbers the game gives a vehicle that no colors are set for: an entry of the list of its model.
 * The game goes through the list from one vehicle of the model to the next, and starts at the second entry.
 * See "Colors" in docs/models.md.
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param name - The name of the model
 * @param cache - What was read of the game before
 * @returns The four numbers, or null when the file could not be read or has no list for the model
 */
async function readPaint(folder: TNullable<IGameFolder>, name: string, cache: IGameCache): Promise<IRead<TNullable<Uint8Array>>> {
  const loaded = await loadGameFile(folder, VEHICLE_PAINTS_PATH, cache);
  const lists = isNil(loaded.file) ? [] : parseVehicleColors(loaded.file.bytes).models;
  const entries = lists.findLast(list => toNameKey(list.modelName) === toNameKey(name))?.entries ?? [];

  return { value: entries[1 % entries.length] ?? null, cache: loaded.cache, problems: loaded.problems };
}

/**
 * @description
 * Read what tells where an object stands: the bounds of its collision model. A weapon and a clump that cannot be
 * animated have fixed ones, and a custom object that brings a collision model has those of its own file.
 * Any other custom object has those of the model it is based on.
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param definition - The definition of the object
 * @param clump - Its model file
 * @param custom - The custom model, or null for a model of the game or of SA-MP
 * @param table - What each model number is
 * @param cache - What was read of the game before
 * @returns The bounds, or null when none are needed or there are none
 */
async function readBounds(folder: TNullable<IGameFolder>, definition: TModelDefinition, clump: IClump, custom: TNullable<ICustomModel>, table: IModelTable, cache: IGameCache): Promise<IRead<TNullable<ICollisionBounds>>> {
  const owner = isDefined(custom) ? table.models.get(custom.base) : definition;
  const isFixed = definition.kind === EModelKind.WEAPON || definition.kind === EModelKind.CLUMP;

  if (isFixed || isNil(owner) || (isDefined(custom) && isDefined(findCustomSphere(clump)))) {
    return { value: null, cache, problems: [] };
  }

  const loaded = await loadBounds(folder, owner, table, cache);

  return { value: loaded.bounds, cache: loaded.cache, problems: loaded.problems };
}

/**
 * @description
 * Read what is particular to the kind of a model: the bounds of an object, the handling and the colors of a vehicle,
 * and the animation of a skin
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param definition - The definition of the model
 * @param clump - Its model file
 * @param custom - The custom model, or null for a model of the game or of SA-MP
 * @param table - What each model number is
 * @param cache - What was read of the game before
 * @returns What was read, with null for what the kind has no use for
 */
async function readParticulars(folder: TNullable<IGameFolder>, definition: TModelDefinition, clump: IClump, custom: TNullable<ICustomModel>, table: IModelTable, cache: IGameCache): Promise<IRead<IParticulars>> {
  if (definition.kind === EModelKind.VEHICLE) {
    const handling = await readHandling(folder, definition.handlingName, cache);
    const paint = await readPaint(folder, definition.modelName, handling.cache);

    return { value: { ...NO_PARTICULARS, handling: handling.value, paint: paint.value, paintProblems: paint.problems }, cache: paint.cache, problems: handling.problems };
  }

  if (definition.kind === EModelKind.SKIN) {
    const { animation, cache: read, problems } = await loadIdleAnimation(folder, definition.animationGroup, cache);

    return { value: { ...NO_PARTICULARS, animation }, cache: read, problems };
  }

  const bounds = await readBounds(folder, definition, clump, custom, table, cache);

  return { value: { ...NO_PARTICULARS, bounds: bounds.value }, cache: bounds.cache, problems: bounds.problems };
}

/**
 * @description
 * Read all a model is drawn from
 *
 * @param folder - The game's folder, or null when there is none to read from
 * @param subject - What the client draws for the number the model is asked for by
 * @param table - What each model number is
 * @param cache - What was read of the game before
 * @returns The model, with no source when it has no definition or its model file could not be read
 */
async function readModel(folder: TNullable<IGameFolder>, subject: IPreviewSubject, table: IModelTable, cache: IGameCache): Promise<IRead<IGameModel>> {
  const { definition } = subject;
  const files = listPreviewFiles(subject, table);

  if (isNil(definition) || isNil(files)) {
    return { value: { subject, source: null, problems: [], paintProblems: [] }, cache, problems: [] };
  }

  const custom = findCustomModel(cache, definition.id);
  const model = await readClump(folder, definition, custom, cache);

  if (isNil(model.value)) {
    return { value: { subject, source: null, problems: model.problems, paintProblems: [] }, cache: model.cache, problems: model.problems };
  }

  const clump = model.value;
  const textures = await readTextures(folder, files.dictionaryNames, definition.kind === EModelKind.VEHICLE ? null : clump, custom, model.cache);
  const particulars = await readParticulars(folder, definition, clump, custom, table, textures.cache);
  const problems = [...textures.problems, ...particulars.problems];
  const { paintProblems, ...rest } = particulars.value;

  return { value: { subject, source: { clump, dictionaries: textures.value, palette: PALETTE, ...rest }, problems, paintProblems }, cache: particulars.cache, problems };
}

/**
 * @description
 * Read all the preview of a model number is drawn from: what the client draws for the number, its model file,
 * its textures, and what its kind needs besides, each from where the game takes it. Any number the client previews
 * works alike: a model of the game, one SA-MP adds, a custom one, and the placeholder for a number that is none.
 * A model that was read before is not read again. The ones read last are kept, up to a limit.
 * Whatever cannot be read comes back as a problem and costs what it holds. Without its model file a model has no source.
 * See "What a preview needs" in docs/assets.md.
 *
 * @param folder - The game's folder, or null when there is none to read from and only what was read before is at hand
 * @param model - The model number, as a preview has it
 * @param cache - What was read of the game before
 * @param inUse - Numbers of models that are kept whatever the limit, none when left out
 * @returns The model, what has been read of the game, and what could not be read
 */
export async function loadModel(folder: TNullable<IGameFolder>, model: number, cache: IGameCache, inUse: ReadonlySet<number> = new Set()): Promise<ILoadedModel> {
  const { table, cache: defined, problems } = await loadDefinitions(folder, cache);
  const kept = defined.models.models.get(model);

  if (isDefined(kept)) {
    return { model: kept, cache: defined, problems: [...problems, ...kept.problems] };
  }

  const { value, cache: read, problems: reasons } = await readModel(folder, resolvePreview(model, table), table, defined);
  const others = Array.from(read.models.models);
  const surplus = others.filter(([number]) => !inUse.has(number)).slice(0, Math.max(others.length + 1 - MAX_KEPT_MODELS, 0)).map(([number]) => number);
  const models = new Map([...others.filter(([number]) => !surplus.includes(number)), [model, value] as const]);

  return { model: value, cache: { ...read, models: { ...read.models, models } }, problems: [...problems, ...reasons] };
}
