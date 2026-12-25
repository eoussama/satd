/**
 * @description
 * The screen a TextDraw is laid out on.
 * The game works in the real pixels of the player's resolution, and some of its sizes do not grow with it,
 * so a TextDraw is laid out at one resolution and never scaled from another.
 */
export interface IScreen {

  /**
   * @description
   * The width of the screen, in pixels
   */
  readonly width: number;

  /**
   * @description
   * The height of the screen, in pixels
   */
  readonly height: number;
}
