import type { TNullable } from "@eoussama/core";

import type { ICatalogModel } from "../types/index.ts";

import { CATALOG_MODELS } from "../consts/index.ts";



/**
 * @description
 * The models of the catalog, each under its number
 */
const BY_ID: ReadonlyMap<number, ICatalogModel> = new Map(CATALOG_MODELS.map(model => [model.id, model]));

/**
 * @description
 * Check if a model answers to a word: its number starts with it, or one of its names holds it, in any letter case
 *
 * @param model - The model
 * @param word - The word, in small letters
 * @returns True if the model answers to it, false otherwise
 */
function answersTo(model: ICatalogModel, word: string): boolean {
  return String(model.id).startsWith(word) || [model.name, model.modelName, ...model.aliases].some(name => name.toLowerCase().includes(word));
}

/**
 * @description
 * Find what people call a model
 *
 * @param id - The model number
 * @returns The model with its names, or null for a number people have no name for
 */
export function findCatalogModel(id: number): TNullable<ICatalogModel> {
  return BY_ID.get(id) ?? null;
}

/**
 * @description
 * Look for models the way a person types what they look for: words in any order and any letter case,
 * each of which is the start of a number or a part of one of the names of a model.
 * It looks through any models that are given, so the objects of the player's own game can be looked through with it.
 *
 * @param query - What was typed
 * @param models - The models to look through, those of the catalog when left out
 * @returns The models that answer to every word, in the order they were given, or all of them when nothing was typed
 */
export function searchModels<TModel extends ICatalogModel = ICatalogModel>(query: string, models?: ReadonlyArray<TModel>): ReadonlyArray<ICatalogModel | TModel> {
  const words = query.toLowerCase().split(/\s+/).filter(word => word !== "");

  return (models ?? CATALOG_MODELS).filter(model => words.every(word => answersTo(model, word)));
}
