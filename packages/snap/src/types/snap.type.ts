import type { TAxis } from "../enums/index.ts";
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
 * A gap to draw where a rectangle is evenly spaced: the room between two rectangles side by side, as wide as another gap
 */
export interface ISnapGap {

  /**
   * @description
   * The axis the gap is measured along.
   * A gap on the x axis lies between a rectangle and the next one to its right.
   */
  readonly axis: TAxis;

  /**
   * @description
   * Where the gap starts on its axis, which is where the rectangle before it ends
   */
  readonly start: number;

  /**
   * @description
   * Where the gap ends on its axis, which is where the rectangle after it starts
   */
  readonly end: number;

  /**
   * @description
   * Where to draw the gap on the other axis: the middle of the stretch its two rectangles share,
   * or of what lies between them when they share none
   */
  readonly position: number;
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
   * A moved rectangle goes to the grid by its left side and its top, which keeps its size,
   * and a resized one by the edges its handle drags.
   */
  readonly grid?: IGrid;
}

/**
 * @description
 * How a rectangle snaps as it is resized
 */
export interface ISnapResizeOptions extends ISnapOptions {

  /**
   * @description
   * Whether the rectangle keeps the ratio of its width to its height as it snaps.
   * A rectangle without a width or a height has no ratio to keep.
   */
  readonly keepRatio?: boolean;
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
   * How far the snap took the rectangle on each axis, or the edge its handle drags when it is resized.
   * It is 0 on an axis nothing snapped on, and on an axis the handle drags no edge of.
   */
  readonly delta: IPoint;

  /**
   * @description
   * The lines to draw, one for every candidate the rectangle lies on where it ends up.
   * Those of the x axis come first, and those of an axis come by position.
   */
  readonly lines: ReadonlyArray<ISnapLine>;

  /**
   * @description
   * The gaps to draw, when the rectangle is evenly spaced with its neighbors where it ends up.
   * Those of the x axis come first. On an axis, the gaps the rectangle has with its neighbors come first,
   * then the gaps between neighbors that are as wide, from the start of the axis to its end.
   * A resized rectangle has none.
   */
  readonly gaps: ReadonlyArray<ISnapGap>;
}
