/**
 * @description
 * Two numbers the game takes as a pair, such as a place on the canvas or a size
 */
export interface IVector2 {

  /**
   * @description
   * The horizontal one
   */
  readonly x: number;

  /**
   * @description
   * The vertical one
   */
  readonly y: number;
}

/**
 * @description
 * Three numbers the game takes together, one for each axis of its world
 */
export interface IVector3 {

  /**
   * @description
   * The one for the x axis
   */
  readonly x: number;

  /**
   * @description
   * The one for the y axis
   */
  readonly y: number;

  /**
   * @description
   * The one for the z axis
   */
  readonly z: number;
}
