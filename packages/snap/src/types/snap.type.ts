import type { ISnapCandidate } from "./candidate.type.ts";
import type { IGrid } from "./grid.type.ts";
import type { IPoint } from "./point.type.ts";
import type { IRect } from "./rect.type.ts";



/**
 * @description
 * A line to draw where a rectangle snapped: a candidate the rectangle lies on, stretched to reach the rectangle
 */
export interface ISnapLine extends ISnapCandidate {

  /**
   * @description
   * Where the line starts on the other axis: where the rectangle starts, or what the candidate came from if that starts first
   */
  readonly start: number;

  /**
   * @description
   * Where the line ends on the other axis: where the rectangle ends, or what the candidate came from if that ends last
   */
  readonly end: number;
}

/**
 * @description
 * How a rectangle snaps
 */
export interface ISnapOptions {

  /**
   * @description
   * How near a candidate has to be for a rectangle to snap to it, in the units of the rectangles.
   * Whoever calls turns a distance in screen pixels into those units, by the zoom.
   */
  readonly threshold: number;

  /**
   * @description
   * The grid a rectangle goes to on an axis where no candidate is within the threshold, if there is a grid.
   * Candidates come first: where one is near, the grid is not looked at on that axis.
   * A moved rectangle goes to the grid by its left side and its top, which keeps its size.
   */
  readonly grid?: IGrid;
}

/**
 * @description
 * Where a rectangle ends up once it has snapped, and what to draw to explain why
 */
export interface ISnapResult {

  /**
   * @description
   * The rectangle, where the snap leaves it
   */
  readonly rect: IRect;

  /**
   * @description
   * How far the snap took the rectangle on each axis, which is 0 on an axis it did not snap on
   */
  readonly delta: IPoint;

  /**
   * @description
   * The lines to draw, one for every candidate the rectangle lies on where it ends up.
   * Those of the x axis come first, and those of an axis come by position.
   */
  readonly lines: ReadonlyArray<ISnapLine>;
}
