import type { TNullable } from "@eoussama/core";



/**
 * @description
 * How far apart the lines of the grid are drawn at a zoom, in canvas units
 */
export interface IGridSteps {

  /**
   * @description
   * How far apart the lines are, which is the size of the grid, or null when they would be too close to draw
   */
  readonly minor: TNullable<number>;

  /**
   * @description
   * How far apart the major lines are: a multiple of the size of the grid that keeps them a readable distance apart
   */
  readonly major: number;
}
