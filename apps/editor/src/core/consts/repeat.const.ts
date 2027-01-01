import type { TScope } from "@satd/model";

import type { IGrid } from "../types/repeat.type.ts";

import { t } from "@satd/language";
import { CANVAS_HEIGHT, CANVAS_WIDTH, EScope, MAX_GLOBAL_TEXTDRAWS } from "@satd/model";



/**
 * @description
 * What the step that repeats something in a grid is called, and what it is done in
 */
export const REPEAT_TITLE = t("repeat.repeatInAGrid");

/**
 * @description
 * The numbers the first grid of a window starts with, where there is room for as many
 */
export const START_GRID: IGrid = { columns: 4, rows: 3, gap: { x: 8, y: 8 } };

/**
 * @description
 * The grid that has only what is repeated in it
 */
export const NO_GRID: IGrid = { columns: 1, rows: 1, gap: { x: 0, y: 0 } };

/**
 * @description
 * The most columns and the most rows there can be: as many as TextDraws a server holds
 */
export const GRID_COUNT_MAX = MAX_GLOBAL_TEXTDRAWS;

/**
 * @description
 * The widest gap on each axis, which is the canvas from side to side: what is farther away is on no screen
 */
export const GRID_GAP_MAX = { x: CANVAS_WIDTH, y: CANVAS_HEIGHT };

/**
 * @description
 * How far one is from the one before it at the least, in canvas units, so that none hides another whole
 */
export const GRID_STEP_MIN = 1;

/**
 * @description
 * How many decimals a gap is asked for with
 */
export const GRID_GAP_DECIMALS = 2;

/**
 * @description
 * How many pixels the letter of a field is dragged for one more column or row, of which each is a copy of all that is repeated
 */
export const GRID_COUNT_PIXELS = 12;

/**
 * @description
 * What is said of a grid that is more than a server holds, by the scope there would be too many of
 */
export const GRID_EXCESS: Readonly<Record<TScope, (count: number, limit: number) => string>> = {
  [EScope.GLOBAL]: (count, limit) => t("repeat.thatMakesCountGlobalTextdrawsAServer", { count, limit }),
  [EScope.PLAYER]: (count, limit) => t("repeat.thatMakesCountPerPlayerTextdrawsA", { count, limit }),
};
