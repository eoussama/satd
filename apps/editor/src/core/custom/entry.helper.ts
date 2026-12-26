import type { TNullable } from "@eoussama/core";
import type { ICatalogModel } from "@satd/catalog";

import type { ICustomEntry, ICustomFile, ICustomStatus } from "../types/custom.type.ts";

import { isObject } from "@eoussama/core";
import { EModelGroup } from "@satd/catalog";
import { CUSTOM_OBJECT_MODELS, CUSTOM_SKIN_MODELS } from "@satd/game";
import { isCustomNumber, isCustomSkinNumber } from "../model/number.helper.ts";



/**
 * @description
 * What the hash of a file looks like
 */
const HASH = /^[\da-f]{64}$/;

/**
 * @description
 * Read what a project says of a file of a custom model from a value that is not trusted
 *
 * @param value - The value to read
 * @returns The file, or null if the value does not tell of one
 */
function readFile(value: unknown): TNullable<ICustomFile> {
  return isObject(value) && typeof value.name === "string" && typeof value.size === "number" && Number.isInteger(value.size) && value.size >= 0 && typeof value.hash === "string" && HASH.test(value.hash)
    ? { name: value.name, size: value.size, hash: value.hash }
    : null;
}

/**
 * @description
 * Put a custom model among those of a project, in place of the one it has under the same number if there is one
 *
 * @param customs - The custom models of the project
 * @param custom - The one to put among them
 * @returns The custom models with it, from the lowest number up
 */
export function withCustom(customs: ReadonlyArray<ICustomEntry>, custom: ICustomEntry): ReadonlyArray<ICustomEntry> {
  return [...customs.filter(other => other.model !== custom.model), custom].sort((first, second) => first.model - second.model);
}

/**
 * @description
 * Read the custom models a project has from a value that is not trusted. Whatever in it is not one is left out,
 * and so is one under a number no server can give, and a second one of a number.
 *
 * @param value - The value to read
 * @returns The custom models, none if the value is not a list
 */
export function readCustomEntries(value: unknown): Array<ICustomEntry> {
  const entries = new Map<number, ICustomEntry>();

  for (const item of Array.isArray(value) ? value as ReadonlyArray<unknown> : []) {
    if (!isObject(item) || typeof item.model !== "number" || !Number.isInteger(item.model) || !isCustomNumber(item.model) || typeof item.base !== "number" || !Number.isInteger(item.base) || item.base < 0) {
      continue;
    }

    const shape = readFile(item.shape);
    const textures = readFile(item.textures);

    if (shape !== null && textures !== null && !entries.has(item.model)) {
      entries.set(item.model, { model: item.model, base: item.base, shape, textures });
    }
  }

  return Array.from(entries.values());
}

/**
 * @description
 * Tell what a custom model is called: by its model file, without the extension
 *
 * @param entry - The custom model
 * @returns Its name
 */
export function getCustomName(entry: ICustomEntry): string {
  return entry.shape.name.replace(/\.[^.]*$/, "");
}

/**
 * @description
 * List the custom models whose files this browser does not have
 *
 * @param statuses - How each stands, by its number
 * @returns Their numbers
 */
export function findLostCustoms(statuses: ReadonlyMap<number, ICustomStatus>): ReadonlySet<number> {
  return new Set(Array.from(statuses.values()).filter(status => status.isMissing).map(status => status.model));
}

/**
 * @description
 * Give the name of the sprite library that is the dictionary of a custom model: mdl and its number, whose minus sign
 * reads as a hyphen, as in mdl-2000
 *
 * @param model - The number of the model
 * @returns The name of the library
 */
export function toCustomLibrary(model: number): string {
  return `mdl${model}`;
}

/**
 * @description
 * List the custom models of a project as the model picker offers models
 *
 * @param entries - The custom models
 * @returns A model for each, called by its model file
 */
export function toCustomModels(entries: ReadonlyArray<ICustomEntry>): Array<ICatalogModel> {
  return entries.map(entry => ({
    id: entry.model,
    name: getCustomName(entry),
    modelName: entry.shape.name,
    aliases: ["custom"],
    group: isCustomSkinNumber(entry.model) ? EModelGroup.SKIN : EModelGroup.OBJECT,
  }));
}

/**
 * @description
 * Propose a number for another custom model: the first one of its kind the project has no model under
 *
 * @param isSkin - Whether it is a skin, and an object otherwise
 * @param entries - The custom models the project has
 * @returns The number
 */
export function proposeNumber(isSkin: boolean, entries: ReadonlyArray<ICustomEntry>): number {
  const taken = new Set(entries.map(entry => entry.model));
  const [first] = isSkin ? CUSTOM_SKIN_MODELS : CUSTOM_OBJECT_MODELS.toReversed();
  let number = first ?? 0;

  while (taken.has(number)) {
    number += isSkin ? 1 : -1;
  }

  return number;
}
