import type { TAxis } from "../enums/index.ts";



/**
 * @description
 * A guide: a straight line the user lays across the whole plane to snap to
 */
export interface IGuide {

  /**
   * @description
   * What tells it from every other guide
   */
  readonly id: string;

  /**
   * @description
   * The axis its position is on.
   * A guide on the x axis stands upright, at an x.
   */
  readonly axis: TAxis;

  /**
   * @description
   * Where it is on its axis
   */
  readonly position: number;
}
