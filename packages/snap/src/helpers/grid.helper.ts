import type { IGrid, IPoint } from "../types/index.ts";

import { roundToStep, tidy } from "./step.helper.ts";



/**
 * @description
 * Snap a value to the nearest line of a grid on one axis.
 * A value halfway between two lines goes to the greater one.
 * A size that is not a positive finite number has no lines, nor has an origin that is not a finite number, and they snap nothing.
 *
 * @param value - The value to snap
 * @param size - How far apart the lines are
 * @param origin - A place one of the lines passes through, which the others are counted from
 * @returns The place of the nearest line, or the value as it is when there are no lines
 */
export function snapToGrid(value: number, size: number, origin: number = 0): number {
  if (!Number.isFinite(origin)) {
    return value;
  }

  const offset = value - origin;
  const rounded = roundToStep(offset, size);

  // A value the rounding leaves alone is on a line already, or has no line to go to.
  return rounded === offset ? value : tidy(origin + rounded, origin, rounded);
}

/**
 * @description
 * Snap a point to the nearest crossing of a grid.
 * An axis without lines leaves the point where it is on that axis.
 *
 * @param point - The point to snap
 * @param grid - The grid to snap it to
 * @returns The snapped point
 */
export function snapPointToGrid(point: IPoint, grid: IGrid): IPoint {
  return {
    x: snapToGrid(point.x, grid.size.x, grid.origin.x),
    y: snapToGrid(point.y, grid.size.y, grid.origin.y),
  };
}
