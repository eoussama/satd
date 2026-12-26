import type { IVector2, TColor } from "@satd/model";



/**
 * @description
 * Where in San Andreas the player stands whose map is shown, in meters from its middle: Grove Street in Los Santos.
 * It has streets on every side, and what the map shows around it lies in two tiles.
 */
export const PLAYER_PLACE: IVector2 = { x: 2495, y: -1687 };

/**
 * @description
 * How far the map reaches from the player to each side, in meters. It is so for a player on foot and in a slow vehicle, and more in a fast one.
 */
export const MAP_RANGE = 180;

/**
 * @description
 * How long a side of a tile of the map is, in meters
 */
export const TILE_SIZE = 500;

/**
 * @description
 * How many tiles the map has in a row, and how many rows. They are counted from its upper left corner, row by row.
 */
export const TILE_COUNT = 12;

/**
 * @description
 * What the name of a tile starts with, before its number. Each is a texture in a dictionary of its own, which has the same name.
 */
export const TILE_NAME = "radar";

/**
 * @description
 * What the map shows where it has no tile: the sea
 */
export const SEA_COLOR: TColor = 0x6F89AAFF;

/**
 * @description
 * The ground of the map for as long as the tiles of the game are not known: one quiet color throughout.
 * It is this project's, and stands for no place.
 */
export const PLAIN_GROUND_COLOR: TColor = 0x59654EFF;
