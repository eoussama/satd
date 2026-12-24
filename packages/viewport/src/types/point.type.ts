/**
 * @description
 * Two numbers, one along each axis: a place on the screen or in the world, or how far apart two places are
 */
export interface IPoint {

  /**
   * @description
   * The one along the x axis, which grows to the right
   */
  readonly x: number;

  /**
   * @description
   * The one along the y axis, which grows down
   */
  readonly y: number;
}
