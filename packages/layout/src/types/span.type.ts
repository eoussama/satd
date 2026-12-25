/**
 * @description
 * The smallest rectangle around some others, as it is worked out: it is written over with each rectangle that is added.
 * A screen has tens of thousands of glyphs, and a drag of all of them has each measured with every move of the pointer.
 */
export interface ISpan {

  /**
   * @description
   * Its left edge, which is Infinity while nothing was added
   */
  left: number;

  /**
   * @description
   * Its top edge, which is Infinity while nothing was added
   */
  top: number;

  /**
   * @description
   * Its right edge, which is -Infinity while nothing was added
   */
  right: number;

  /**
   * @description
   * Its bottom edge, which is -Infinity while nothing was added
   */
  bottom: number;

  /**
   * @description
   * Whether nothing was added
   */
  isEmpty: boolean;
}
