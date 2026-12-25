/**
 * @description
 * How much of the viewport is covered from each of its edges, in screen pixels,
 * such as by rulers that run along its top and its left
 */
export interface IInsets {

  /**
   * @description
   * How far the viewport is covered from its top edge down
   */
  readonly top: number;

  /**
   * @description
   * How far the viewport is covered from its right edge to the left
   */
  readonly right: number;

  /**
   * @description
   * How far the viewport is covered from its bottom edge up
   */
  readonly bottom: number;

  /**
   * @description
   * How far the viewport is covered from its left edge to the right
   */
  readonly left: number;
}

/**
 * @description
 * What insets are given as: the edges the viewport is covered from. An edge that is left out is not covered.
 */
export type TInsetsInit = Partial<IInsets>;
