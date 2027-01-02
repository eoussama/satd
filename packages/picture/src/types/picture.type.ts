/**
 * @description
 * A picture that was read from a file
 */
export interface IReadPicture {

  /**
   * @description
   * How many pixels wide it is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall it is
   */
  readonly height: number;

  /**
   * @description
   * Its pixels row by row from the top left, 4 bytes each: red, green, blue and alpha, the color not multiplied by the alpha
   */
  readonly pixels: Uint8Array<ArrayBuffer>;
}

/**
 * @description
 * A rectangle of whole pixels
 */
export interface IPart {

  /**
   * @description
   * Where it starts across
   */
  readonly x: number;

  /**
   * @description
   * Where it starts down
   */
  readonly y: number;

  /**
   * @description
   * How wide it is
   */
  readonly width: number;

  /**
   * @description
   * How tall it is
   */
  readonly height: number;
}
