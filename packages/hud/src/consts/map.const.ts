import type { IVector2 } from "@satd/model";



/**
 * @description
 * How wide a screen is at the least, in times its height, for the client to keep the shape of the map.
 * A screen of 16:10 is exactly that wide, and counts.
 */
export const WIDE_RATIO = Math.fround(1.6);

/**
 * @description
 * How many pixels a unit of a map that keeps its shape takes for each row of the screen, across and down
 */
export const FIXED_MAP_SCALE: IVector2 = { x: Math.fround(0.00222), y: Math.fround(0.00242) };

/**
 * @description
 * How many units the map has, across and down
 */
export const MAP_SIZE: IVector2 = { x: 94, y: 76 };

/**
 * @description
 * How many units a map has that SA-MP 0.3.7-R3 and later keep the shape of, across and down
 */
export const FIXED_MAP_SIZE: IVector2 = { x: 96, y: 82 };

/**
 * @description
 * How far the map stands from the left edge of the screen, in units of the map
 */
export const MAP_LEFT = 40;

/**
 * @description
 * How far the top of the map stands from the bottom edge of the screen, in units of the map
 */
export const MAP_RISE = 104;

/**
 * @description
 * How far the ring reaches past the map on every side, in units of the map
 */
export const RING_MARGIN = 4;

/**
 * @description
 * How many straight pieces the edge of the map is made of: one for every 15 degrees
 */
export const MAP_SIDES = 24;

/**
 * @description
 * How far the letter for north and the corners of the arrow reach from their middle, in units of the map.
 * The game cuts what they come to in pixels to a whole number.
 */
export const BLIP_REACH = 8;
