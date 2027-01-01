import type { TNullable } from "@eoussama/core";
import type { TModelDefinition } from "@satd/models";
import type { IModelTable } from "@satd/preview";

import type { ICustomModel, ICustomModelFiles, IGameCache, IGameLoad, IGameProblem, ISourceFile } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { parseTextureDictionary } from "@satd/assets";
import { t } from "@satd/language";
import { EArchiveEntryKind, EModelKind, parseClump } from "@satd/models";

import { CUSTOM_FOLDER, CUSTOM_OBJECT_MODELS, CUSTOM_SKIN_MODELS } from "../consts/index.ts";
import { EGameProblemCode } from "../enums/index.ts";
import { toSourceFile } from "./file.helper.ts";



/**
 * @description
 * The place of a file of a custom model: the folder of custom models, the model it is based on, its own number,
 * and the extension of the file
 */
const CUSTOM_PLACE = new RegExp(`^${CUSTOM_FOLDER}/(\\d+)/(-?\\d+)\\.(?:${EArchiveEntryKind.MODEL}|${EArchiveEntryKind.DICTIONARY})$`);

/**
 * @description
 * How many characters the name of a library has at most for the client to read the number of a custom model from it
 */
const MAX_CUSTOM_LIBRARY_LENGTH = 9;

/**
 * @description
 * The number in the name of a library that is the dictionary of a custom model, read the way C reads one:
 * up to the first character that is no digit
 */
const CUSTOM_LIBRARY = /^mdl\s*([-+]?\d+)/;

/**
 * @description
 * Check if a number lies in a range, both ends included
 *
 * @param value - The number
 * @param range - The least and the greatest number of the range
 * @returns True if it does, false otherwise
 */
function isWithin(value: number, range: readonly [number, number]): boolean {
  const [least, greatest] = range;

  return Number.isInteger(value) && value >= least && value <= greatest;
}

/**
 * @description
 * Give the place a file of a custom model is kept under. The model it is based on is part of it,
 * so that what is stored of a game says it as well.
 *
 * @param custom - The custom model
 * @param kind - Which of its two files
 * @returns The place, in the form paths are compared in
 */
export function toCustomPlace(custom: ICustomModel, kind: typeof EArchiveEntryKind.DICTIONARY | typeof EArchiveEntryKind.MODEL): string {
  return `${CUSTOM_FOLDER}/${custom.base}/${custom.model}.${kind}`;
}

/**
 * @description
 * List the custom models that are at hand: the ones that were handed in, on this visit or on an earlier one
 *
 * @param cache - What was read of the game
 * @returns The custom models, from the lowest number up
 */
export function listCustomModels(cache: IGameCache): ReadonlyArray<ICustomModel> {
  const customs = new Map<number, ICustomModel>();

  for (const place of cache.files.keys()) {
    const [, base, model] = CUSTOM_PLACE.exec(place) ?? [];

    if (isDefined(base) && isDefined(model)) {
      customs.set(Number(model), { model: Number(model), base: Number(base) });
    }
  }

  return Array.from(customs.values()).sort((first, second) => first.model - second.model);
}

/**
 * @description
 * Find a custom model by its number
 *
 * @param cache - What was read of the game
 * @param model - The number of the model
 * @returns The custom model, or null when none of that number is at hand
 */
export function findCustomModel(cache: IGameCache, model: number): TNullable<ICustomModel> {
  return listCustomModels(cache).find(custom => custom.model === model) ?? null;
}

/**
 * @description
 * Tell what is wrong with a file of a custom model, by reading it the way it is read for a preview
 *
 * @param custom - The custom model
 * @param files - Its two files
 * @returns What is wrong with either file, which is nothing for files the game reads
 */
function checkCustomFiles(custom: ICustomModel, files: ICustomModelFiles): ReadonlyArray<IGameProblem> {
  const [modelError] = parseClump(files.model);
  const [dictionaryError] = parseTextureDictionary(files.dictionary);

  return [
    ...isNil(modelError) ? [] : [{ code: EGameProblemCode.INVALID_MODEL, path: toCustomPlace(custom, EArchiveEntryKind.MODEL), message: t("game.theModelFileOfCustomModelModel", { model: custom.model, message: modelError.message }) }],
    ...isNil(dictionaryError) ? [] : [{ code: EGameProblemCode.INVALID_DICTIONARY, path: toCustomPlace(custom, EArchiveEntryKind.DICTIONARY), message: t("game.theTextureDictionaryOfCustomModelModel", { model: custom.model, message: dictionaryError.message }) }],
  ];
}

/**
 * @description
 * Take in a custom model of a server, which open.mp and the 0.3.DL version of SA-MP have: the two files a script
 * hands out and the numbers it declares them with. From then on the model is read, drawn and kept like any other,
 * and a sprite can take a texture from its dictionary by naming the library mdl and the number, as in mdl-2000:logo.
 * A model that is at hand under the same number gives way to it. A number no server can give a custom model,
 * and a file the game cannot read, are problems, and nothing is taken in then.
 * Whether the model it is based on is one it can be made from is said when the definition files are read.
 * See "Custom models" in docs/models.md.
 *
 * @param custom - The number of the model and that of the model it is based on
 * @param files - The bytes of its two files
 * @param cache - What was read of the game before
 * @returns What has been read of the game with the model, and what kept it from being taken in if anything did
 */
export function addCustomModel(custom: ICustomModel, files: ICustomModelFiles, cache: IGameCache): IGameLoad {
  const isNumbered = isWithin(custom.model, CUSTOM_SKIN_MODELS) || isWithin(custom.model, CUSTOM_OBJECT_MODELS);

  if (!isNumbered || !Number.isInteger(custom.base) || custom.base < 0) {
    const message = isNumbered
      ? t("game.customModelModelIsBasedOnBase", { model: custom.model, base: custom.base })
      : t("game.modelIsNotTheNumberOfA", { model: custom.model, skinFirst: CUSTOM_SKIN_MODELS[0]!, skinLast: CUSTOM_SKIN_MODELS[1]!, objectFirst: CUSTOM_OBJECT_MODELS[1]!, objectLast: CUSTOM_OBJECT_MODELS[0]! });

    return { cache, problems: [{ code: EGameProblemCode.INVALID_CUSTOM_MODEL, path: null, message }] };
  }

  const problems = checkCustomFiles(custom, files);

  if (problems.length > 0) {
    return { cache, problems };
  }

  const { files: kept, ...rest } = removeCustomModel(custom.model, cache);
  const added = [toSourceFile(toCustomPlace(custom, EArchiveEntryKind.MODEL), files.model), toSourceFile(toCustomPlace(custom, EArchiveEntryKind.DICTIONARY), files.dictionary)];

  return { cache: { ...rest, files: new Map([...kept, ...added.map(file => [file.path, file] as const)]) }, problems: [] };
}

/**
 * @description
 * Let go of a custom model, with all that was made of it. A preview of its number shows what the client shows
 * for a number no model has: the placeholder.
 *
 * @param model - The number of the model
 * @param cache - What was read of the game before
 * @returns What has been read of the game, without the model
 */
export function removeCustomModel(model: number, cache: IGameCache): IGameCache {
  const isKept = ([place]: readonly [string, unknown]): boolean => CUSTOM_PLACE.exec(place)?.[2] !== String(model);

  return {
    ...cache,
    files: new Map<string, ISourceFile>(Array.from(cache.files).filter(isKept)),
    dictionaries: new Map(Array.from(cache.dictionaries).filter(isKept)),
    pictures: new Map(Array.from(cache.pictures).filter(isKept)),
    models: {
      ...cache.models,
      definitions: null,
      models: new Map(Array.from(cache.models.models).filter(([number]) => number !== model)),
      previews: new Map(Array.from(cache.models.previews).filter(([, preview]) => preview.model !== model)),
    },
  };
}

/**
 * @description
 * Give the definition of a custom model, the way the client makes it: as a copy of the definition of the model
 * it is based on, with the files of its own. The client makes a skin from a skin alone,
 * and an object from an object of the map alone.
 *
 * @param custom - The custom model
 * @param table - What the definition files say
 * @returns The definition, or null when the client makes no model of it
 */
export function toCustomDefinition(custom: ICustomModel, table: IModelTable): TNullable<TModelDefinition> {
  const base = table.models.get(custom.base);
  const isSkin = isWithin(custom.model, CUSTOM_SKIN_MODELS);
  const isMade = isSkin ? base?.kind === EModelKind.SKIN : base?.kind === EModelKind.OBJECT || base?.kind === EModelKind.TIMED_OBJECT;

  return isDefined(base) && isMade ? { ...base, id: custom.model, modelName: String(custom.model), dictionaryName: String(custom.model) } : null;
}

/**
 * @description
 * Find the custom model whose dictionary a sprite library is. The client takes a library of up to 9 characters
 * that starts with mdl, in small letters, for the dictionary of the custom model whose number follows.
 *
 * @param library - The name of the library, as a sprite writes it before its colon
 * @param cache - What was read of the game
 * @returns The custom model, or null when the library is that of none that is at hand
 */
export function findCustomLibrary(library: string, cache: IGameCache): TNullable<ICustomModel> {
  const [, number] = library.length <= MAX_CUSTOM_LIBRARY_LENGTH ? CUSTOM_LIBRARY.exec(library) ?? [] : [];

  return isDefined(number) ? findCustomModel(cache, Number(number)) : null;
}
