/**
 * @description
 * Where the world is looked at from.
 * The world is the endless plane things are placed on, and the screen is the viewport it shows through.
 * Both count x to the right and y down, the screen in CSS pixels from the viewport's top left corner.
 * A world point shows on the screen at (point - camera) * zoom.
 */
export interface ICamera {

  /**
   * @description
   * The x of the world point at the viewport's top left corner
   */
  readonly x: number;

  /**
   * @description
   * The y of the world point at the viewport's top left corner
   */
  readonly y: number;

  /**
   * @description
   * How many screen pixels a world unit takes, from ZOOM_MIN to ZOOM_MAX.
   * One outside them is read as the nearer of the two.
   */
  readonly zoom: number;
}

/**
 * @description
 * What a camera is created from: whatever differs from the default camera
 */
export type TCameraInit = Partial<ICamera>;
