/**
 * @description
 * A point of the world as the camera of a model preview hands it to the graphics card, before the card divides
 * by the distance. What the card draws lies between -w and w across and down, and between 0 and w in depth.
 */
export interface IClipPoint {

  /**
   * @description
   * How far to the right of the middle of the picture the point is, times its distance
   */
  readonly x: number;

  /**
   * @description
   * How far above the middle of the picture the point is, times its distance
   */
  readonly y: number;

  /**
   * @description
   * What the depth buffer holds for the point, times its distance
   */
  readonly z: number;

  /**
   * @description
   * How far in front of the camera the point is
   */
  readonly w: number;
}

/**
 * @description
 * A point of the world in the picture of a model preview
 */
export interface IPicturePoint {

  /**
   * @description
   * The column the point lands in, counted to the right. A whole number is the center of a pixel.
   */
  readonly column: number;

  /**
   * @description
   * The row the point lands in, counted down. A whole number is the center of a pixel.
   */
  readonly row: number;

  /**
   * @description
   * What the depth buffer holds for the point: 0 on the near plane, 1 on the far one
   */
  readonly depth: number;
}
