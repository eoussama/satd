/**
 * @description
 * A level of a texture once decoded: its pixels as red, green, blue and alpha
 */
export interface IImage {

  /**
   * @description
   * How many pixels wide the image is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the image is
   */
  readonly height: number;

  /**
   * @description
   * Its pixels row by row from the top left, 4 bytes each: red, green, blue and alpha.
   * The color is plain, not multiplied by the alpha.
   */
  readonly pixels: Uint8Array<ArrayBuffer>;
}
