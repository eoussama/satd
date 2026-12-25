import type { ICatalogModel } from "../types/index.ts";

import { COMPONENTS } from "./component.const.ts";
import { NAMED_OBJECTS } from "./object.const.ts";
import { SAMP_OBJECTS } from "./samp-object.const.ts";
import { SKINS } from "./skin.const.ts";
import { VEHICLES } from "./vehicle.const.ts";
import { WEAPONS } from "./weapon.const.ts";



/**
 * @description
 * Every model people have a name for, in the order of their numbers, for a list to pick one from:
 * the skins, the vehicles, the weapons, the parts of vehicles, some objects of the game, and those SA-MP adds.
 * No number is in it twice.
 */
export const CATALOG_MODELS: ReadonlyArray<ICatalogModel> = [...SKINS, ...VEHICLES, ...WEAPONS, ...COMPONENTS, ...NAMED_OBJECTS, ...SAMP_OBJECTS]
  .sort((first, second) => first.id - second.id);
