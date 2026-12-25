/**
 * @description
 * How the world is put on a canvas for one frame, in the canvas's own pixels, which are device pixels.
 * A world point shows at (point - corner) * scale.
 */
export interface IProjection {

  /**
   * @description
   * The x of the world point at the left edge of the canvas, on the corner of a device pixel
   */
  readonly x: number;

  /**
   * @description
   * The y of the world point at the top edge of the canvas, on the corner of a device pixel
   */
  readonly y: number;

  /**
   * @description
   * How many device pixels a world unit takes
   */
  readonly scale: number;
}
