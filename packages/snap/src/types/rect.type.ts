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
   * How wide it is, which is negative only while a handle drags its left or its right side past the other
   */
  readonly width: number;

  /**
   * @description
   * How tall it is, which is negative only while a handle drags its top or its bottom past the other
   */
  readonly height: number;
}
