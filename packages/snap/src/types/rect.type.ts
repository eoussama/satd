/**
 * @description
 * A rectangle whose sides run along the axes.
 * Its y grows downward, as on the game's screen: its top is its y, and its bottom is its y plus its height.
 */
export interface IRect {

  /**
   * @description
   * Where its left side is
   */
  readonly x: number;

  /**
   * @description
   * Where its top is
   */
  readonly y: number;

  /**
   * @description
   * How wide it is, which is never negative
   */
  readonly width: number;

  /**
   * @description
   * How tall it is, which is never negative
   */
  readonly height: number;
}
