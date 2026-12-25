import type { IViewOptions } from "../types/view.type.ts";

import { EViewOption } from "../enums/view-option.enum.ts";



/**
 * @description
 * The smallest the cells of the grid can be, in canvas units
 */
export const GRID_SIZE_MIN = 1;

/**
 * @description
 * The largest the cells of the grid can be, in canvas units: half the width of the canvas
 */
export const GRID_SIZE_MAX = 320;

/**
 * @description
 * The sizes of grid the editor offers, in canvas units
 */
export const GRID_SIZES: ReadonlyArray<number> = [1, 2, 4, 5, 8, 10, 16, 20, 32, 50];

/**
 * @description
 * The view options of someone who has changed none: the rulers shown, the grid hidden, snapping on,
 * and a grid of 10 units, which puts its lines on the round positions scripts are written with
 */
export const DEFAULT_VIEW_OPTIONS: IViewOptions = {
  [EViewOption.GRID]: false,
  [EViewOption.RULERS]: true,
  [EViewOption.SNAPPING]: true,
  gridSize: 10,
};
