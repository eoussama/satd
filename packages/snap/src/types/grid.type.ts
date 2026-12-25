import type { IPoint } from "./point.type.ts";



/**
 * @description
 * A grid: lines a fixed distance apart along each axis, counted from an origin
 */
export interface IGrid {

  /**
   * @description
   * How far apart its lines are on each axis.
   * An axis whose size is not a positive finite number has no lines.
   */
  readonly size: IPoint;

  /**
   * @description
   * A place one of its lines passes through on each axis, which the others are counted from.
   * An axis whose origin is not a finite number has no lines.
   */
  readonly origin: IPoint;
}
