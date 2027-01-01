import type { TNullable } from "@eoussama/core";
import type { ICatalogModel, TModelGroup } from "@satd/catalog";

import type { IModelShelf } from "../types/model.type.ts";

import { COMPONENTS, EModelGroup, EVehicleCategory, findCatalogModel, NAMED_OBJECTS, SAMP_OBJECTS, searchModels, SKINS, VEHICLES, WEAPONS } from "@satd/catalog";
import { t } from "@satd/language";
import { ALL_SHELF, CUSTOM_SHELF, MAP_SHELF, VEHICLE_TITLES } from "../consts/shelf.const.ts";
import { isObjectNumber } from "./number.helper.ts";



/**
 * @description
 * The shelves of the models people have names for, the same for everyone: the vehicles, with a shelf for each sort,
 * the skins, the weapons, the objects SA-MP adds, the parts of vehicles, and the objects of the game that have a name
 */
const CATALOG_SHELVES: ReadonlyArray<IModelShelf> = [
  { id: EModelGroup.VEHICLE, title: t("model.shelf.vehicles"), isPart: false, models: VEHICLES },
  ...Object.values(EVehicleCategory).map(category => ({
    id: `${EModelGroup.VEHICLE}-${category}`,
    title: VEHICLE_TITLES[category],
    isPart: true,
    models: VEHICLES.filter(vehicle => vehicle.category === category),
  })),
  { id: EModelGroup.SKIN, title: t("model.shelf.skins"), isPart: false, models: SKINS },
  { id: EModelGroup.WEAPON, title: t("model.shelf.weapons"), isPart: false, models: WEAPONS },
  { id: EModelGroup.SAMP_OBJECT, title: t("model.shelf.saMpObjects"), isPart: false, models: SAMP_OBJECTS },
  { id: EModelGroup.COMPONENT, title: t("model.shelf.vehicleParts"), isPart: false, models: COMPONENTS },
  { id: EModelGroup.OBJECT, title: t("model.shelf.pickups"), isPart: false, models: NAMED_OBJECTS },
];

/**
 * @description
 * Put every model there is to pick on its shelf: those people have names for, everything else the definition files
 * of the user's game declare that a preview shows, and the models of the user's own server. A shelf with nothing on it is left out.
 *
 * @param names - What the definition files of the user's game call each model, none while that is not known
 * @param customs - The custom models of the project
 * @param only - What tells the shelves there are to be, all of them unless given
 * @returns The shelves, the one with every model first
 */
export function buildShelves(names: ReadonlyMap<number, string>, customs: ReadonlyArray<ICatalogModel> = [], only: TNullable<ReadonlyArray<string>> = null): ReadonlyArray<IModelShelf> {
  const own = new Set(customs.map(model => model.id));
  const group: TModelGroup = EModelGroup.OBJECT;
  const objects = Array.from(names)
    .filter(([id]) => isObjectNumber(id) && findCatalogModel(id) === null && !own.has(id))
    .map(([id, name]): ICatalogModel => ({ id, name, modelName: name, aliases: [], group }))
    .sort((first, second) => first.id - second.id);
  const shelves = [
    { id: CUSTOM_SHELF, title: t("model.shelf.customModels"), isPart: false, models: customs },
    ...CATALOG_SHELVES,
    { id: MAP_SHELF, title: t("model.shelf.mapObjects"), isPart: false, models: objects },
  ].filter(shelf => shelf.models.length > 0 && (only === null || only.includes(shelf.id)));

  return [{ id: ALL_SHELF, title: t("model.shelf.allModels"), isPart: false, models: shelves.filter(shelf => !shelf.isPart).flatMap(shelf => shelf.models) }, ...shelves];
}

/**
 * @description
 * Keep on each shelf the models that answer to what is searched for: words in any order, each the start of a number
 * or a part of a name. A shelf nothing answers on is left out.
 *
 * @param shelves - The shelves, the one with every model first
 * @param query - What was typed
 * @returns The shelves with what was found, or the very same ones when nothing is searched for
 */
export function searchShelves(shelves: ReadonlyArray<IModelShelf>, query: string): ReadonlyArray<IModelShelf> {
  const [all] = shelves;

  if (query.trim() === "" || all === undefined) {
    return shelves;
  }

  // Every model is on the first shelf, so each is only looked at once.
  const found = new Set(searchModels(query, all.models));

  return shelves.map(shelf => ({ ...shelf, models: shelf.models.filter(model => found.has(model)) })).filter(shelf => shelf.models.length > 0);
}

/**
 * @description
 * Find the shelf a model stands on: the narrowest one that has it, so that a boat is found among the boats
 *
 * @param shelves - The shelves
 * @param model - The number of the model
 * @returns What tells the shelf from the others, which is that of the one with every model when no other has it
 */
export function findShelf(shelves: ReadonlyArray<IModelShelf>, model: number): string {
  const holding = shelves.filter(shelf => shelf.id !== ALL_SHELF && shelf.models.some(other => other.id === model));

  return (holding.find(shelf => shelf.isPart) ?? holding[0])?.id ?? ALL_SHELF;
}
