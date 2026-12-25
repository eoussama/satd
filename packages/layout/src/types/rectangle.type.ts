/**
 * @description
 * A rectangle on the screen, by its four edges, in pixels from the left and the top of the screen.
 * The edges are not rounded: the game draws between pixels.
 * Nothing says its right edge lies right of its left one, or its bottom below its top:
 * the game draws a rectangle that is turned around all the same.
 */
export interface IRectangle {

  /**
   * @description
   * Where its left edge is
   */
  readonly left: number;

  /**
   * @description
   * Where its top edge is
   */
  readonly top: number;

  /**
   * @description
   * Where its right edge is
   */
  readonly right: number;

  /**
   * @description
   * Where its bottom edge is
   */
  readonly bottom: number;
}
