import type { TVehicleCategory } from "@satd/catalog";

import { EModelGroup, EVehicleCategory } from "@satd/catalog";
import { t } from "@satd/language";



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
  [EVehicleCategory.AIRPLANE]: t("shelf.airplanes"),
  [EVehicleCategory.BIKE]: t("shelf.bikes"),
  [EVehicleCategory.BOAT]: t("shelf.boats"),
  [EVehicleCategory.CONVERTIBLE]: t("shelf.convertibles"),
  [EVehicleCategory.HELICOPTER]: t("shelf.helicopters"),
  [EVehicleCategory.INDUSTRIAL]: t("shelf.industrial"),
  [EVehicleCategory.LOWRIDER]: t("shelf.lowriders"),
  [EVehicleCategory.OFF_ROAD]: t("shelf.offRoad"),
  [EVehicleCategory.PUBLIC_SERVICE]: t("shelf.publicService"),
  [EVehicleCategory.RC_VEHICLE]: t("shelf.remoteControl"),
  [EVehicleCategory.SALOON]: t("shelf.saloons"),
  [EVehicleCategory.SPORT_VEHICLE]: t("shelf.sportsCars"),
  [EVehicleCategory.STATION_WAGON]: t("shelf.stationWagons"),
  [EVehicleCategory.TRAILER]: t("shelf.trailers"),
  [EVehicleCategory.UNIQUE_VEHICLE]: t("shelf.unique"),
};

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
