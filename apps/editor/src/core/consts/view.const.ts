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
 * The view options of someone who has changed none: the rulers and the guides shown, the grid hidden, snapping on,
 * the TextDraws shown as the game draws them where that can be, and a grid of 10 units,
 * which puts its lines on the round positions scripts are written with
 */
export const DEFAULT_VIEW_OPTIONS: IViewOptions = {
  [EViewOption.GRID]: false,
  [EViewOption.RULERS]: true,
  [EViewOption.GUIDES]: true,
  [EViewOption.SNAPPING]: true,
  [EViewOption.OUTLINE]: false,
  gridSize: 10,
};

/**
 * @description
 * How thick the rulers are along the top and the left of the stage, in CSS pixels
 */
export const RULER_SIZE = 20;

/**
 * @description
 * How much of the stage is left free around what the view is fitted to, in CSS pixels on every side
 */
export const FIT_PADDING = 32;

/**
 * @description
 * How much of what the stage shows a key moves the view by, so that most of what was in view still is
 */
export const KEY_PAN_SHARE = 0.25;
