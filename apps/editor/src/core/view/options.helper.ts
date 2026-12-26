import type { IViewOptions } from "../types/view.type.ts";

import { GRID_SIZE_MAX, GRID_SIZE_MIN } from "../consts/view.const.ts";



/**
 * @description
 * Bring a size to one the cells of the grid can have: a whole number of canvas units from GRID_SIZE_MIN to GRID_SIZE_MAX
 *
 * @param size - The size asked for, in canvas units
 * @returns The nearest size the grid can have, which is the smallest when the one asked for is not a number
 */
export function clampGridSize(size: number): number {
  return Number.isNaN(size) ? GRID_SIZE_MIN : Math.min(GRID_SIZE_MAX, Math.max(GRID_SIZE_MIN, Math.round(size)));
}

/**
 * @description
 * Check if two sets of view options are the same options
 *
 * @param first - View options
 * @param second - Other view options
 * @returns True if nothing of them differs, false otherwise
 */
export function isSameViewOptions(first: IViewOptions, second: IViewOptions): boolean {
  return first.grid === second.grid
    && first.rulers === second.rulers
    && first.guides === second.guides
    && first.snapping === second.snapping
    && first.outline === second.outline
    && first.gridSize === second.gridSize;
}
