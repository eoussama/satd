/**
 * @description
 * A rectangle with its sides along the axes, on the screen or in the world: a corner and how far it runs from it.
 * With a width or a height below zero it is the same area, told from the opposite side.
 */
export interface IRect {

  /**
   * @description
   * The x of its corner, the left one when the width is not below zero
   */
  readonly x: number;

  /**
   * @description
   * The y of its corner, the top one when the height is not below zero
   */
  readonly y: number;

  /**
   * @description
   * How far it runs along the x axis
   */
  readonly width: number;

  /**
   * @description
   * How far it runs along the y axis
   */
  readonly height: number;
}
