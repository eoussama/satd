import type { IGridSteps } from "../types/grid.type.ts";

import { GRID_MAJOR_SPACING, GRID_MINOR_SPACING } from "../consts/stage.const.ts";



/**
 * @description
 * The most times the major lines are spread further apart, which no zoom and no screen come near
 */
const MAJOR_MAX_STEPS = 32;

/**
 * @description
 * Tell how far apart the lines of the grid are drawn, so that it is a grid at any zoom and never noise.
 * The lines are as far apart as the grid is large, and are left out once they would be closer than GRID_MINOR_SPACING.
 * The major lines are every 5th line, and then every 10th, 50th, 100th and so on, the first of those that keeps them
 * GRID_MAJOR_SPACING apart.
 *
 * @param size - The size of the grid, in canvas units
 * @param pixelsPerUnit - How many CSS pixels a canvas unit takes, along the axis where it takes the fewest
 * @returns How far apart the lines and the major lines are, in canvas units
 */
export function getGridSteps(size: number, pixelsPerUnit: number): IGridSteps {
  const spacing = size * pixelsPerUnit;
  let multiple = 5;
  let factor = 2;

  for (let step = 0; step < MAJOR_MAX_STEPS && spacing * multiple < GRID_MAJOR_SPACING; step++) {
    multiple *= factor;
    factor = factor === 2 ? 5 : 2;
  }

  return { minor: spacing >= GRID_MINOR_SPACING ? size : null, major: size * multiple };
}
