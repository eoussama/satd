/**
 * @description
 * An image a screen of TextDraws is painted on: the pixels a player sees, at the resolution of the screen.
 * Its colors are multiplied by its alpha. Painted over a frame that is opaque it stays opaque, and its red,
 * green and blue are the ones the game's graphics card works out. Painted over nothing it holds the TextDraws alone,
 * each pixel with how much of what lies behind the image it hides.
 */
export interface ISurface {

  /**
   * @description
   * How many pixels wide the surface is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the surface is
   */
  readonly height: number;

  /**
   * @description
   * Its pixels row by row from the top left, 4 bytes each: red, green, blue and alpha.
   * The red, the green and the blue are multiplied by the alpha, so a pixel that hides nothing is four zeros.
   */
  readonly pixels: Uint8Array<ArrayBuffer>;
}
