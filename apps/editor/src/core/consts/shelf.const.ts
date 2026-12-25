import type { TVehicleCategory } from "@satd/catalog";

import { EModelGroup, EVehicleCategory } from "@satd/catalog";



/**
 * @description
 * What tells the shelf with every model from the others, which is the one a search shows
 */
export const ALL_SHELF = "all";

/**
 * @description
 * What tells the shelf with the models of the user's own server from the others
 */
export const CUSTOM_SHELF = "custom";

/**
 * @description
 * What tells the shelf with the objects of the user's game that nobody has a name for from the others
 */
export const MAP_SHELF = "map";

/**
 * @description
 * What the shelf of each sort of vehicle is called
 */
export const VEHICLE_TITLES: Readonly<Record<TVehicleCategory, string>> = {
  [EVehicleCategory.AIRPLANE]: "Airplanes",
  [EVehicleCategory.BIKE]: "Bikes",
  [EVehicleCategory.BOAT]: "Boats",
  [EVehicleCategory.CONVERTIBLE]: "Convertibles",
  [EVehicleCategory.HELICOPTER]: "Helicopters",
  [EVehicleCategory.INDUSTRIAL]: "Industrial",
  [EVehicleCategory.LOWRIDER]: "Lowriders",
  [EVehicleCategory.OFF_ROAD]: "Off road",
  [EVehicleCategory.PUBLIC_SERVICE]: "Public service",
  [EVehicleCategory.RC_VEHICLE]: "Remote control",
  [EVehicleCategory.SALOON]: "Saloons",
  [EVehicleCategory.SPORT_VEHICLE]: "Sports cars",
  [EVehicleCategory.STATION_WAGON]: "Station wagons",
  [EVehicleCategory.TRAILER]: "Trailers",
  [EVehicleCategory.UNIQUE_VEHICLE]: "Unique",
};

/**
 * @description
 * The longest side of the small picture a model is shown with in the model picker, in pixels:
 * twice what a tile shows it in, so that it stays sharp on a display that gives a pixel two of its own
 */
export const PORTRAIT_SIZE = 144;

/**
 * @description
 * How many small pictures of models the page holds at once. The ones made longest ago give way to new ones.
 */
export const PORTRAIT_LIMIT = 500;

/**
 * @description
 * How wide a tile of the model picker is at least, in CSS pixels
 */
export const MODEL_TILE_WIDTH = 92;

/**
 * @description
 * How tall a row of tiles of the model picker is, in CSS pixels: with the pictures of the models, and with their names alone
 */
export const MODEL_ROW_HEIGHTS = { pictures: 124, names: 44 } as const;

/**
 * @description
 * The shelves with the models a custom model can be based on, by what it is: a skin on a skin alone, and an object
 * on an object of the map alone, which the parts of vehicles and the pickups are among
 */
export const BASE_SHELVES: Readonly<Record<"skin" | "object", ReadonlyArray<string>>> = {
  skin: [EModelGroup.SKIN],
  object: [EModelGroup.SAMP_OBJECT, EModelGroup.COMPONENT, EModelGroup.OBJECT, MAP_SHELF],
};

/**
 * @description
 * What a custom model is proposed to be based on, until another is chosen: a skin and an object of the map that every game has
 */
export const FIRST_BASES: Readonly<Record<"skin" | "object", number>> = { skin: 7, object: 1337 };
