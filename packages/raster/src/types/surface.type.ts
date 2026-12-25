/**
 * @description
 * An image a screen of TextDraws is painted on: the pixels a player sees, at the resolution of the screen.
 * The red, the green and the blue of a pixel are the ones the game's graphics card works out for it.
 * Its alpha is how much the pixel hides of what lies behind the image: all of it where the image started
 * as a frame of the game, and as much as the TextDraws cover where it started empty.
 * So the colors of a surface are multiplied by its alpha. One that started empty holds the TextDraws as they look
 * over black, and is laid over any picture by adding to each pixel what it does not hide of the picture.
 * That rounds each pixel a second time. The exact pixels of the game over a frame come from painting on that frame.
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
   * The red, the green and the blue are multiplied by the alpha, so a pixel that holds nothing is four zeros.
   */
  readonly pixels: Uint8Array<ArrayBuffer>;
}
