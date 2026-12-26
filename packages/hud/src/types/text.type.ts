import type { ITextDraw, IVector2 } from "@satd/model";



/**
 * @description
 * A text of the HUD. The game prints it with the font code it prints a TextDraw with, so it is one,
 * whose place alone is worked out by other steps than those of the client.
 */
export interface IHudText {

  /**
   * @description
   * What it is as a TextDraw: its text, its font, its size and its colors
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * Where the game prints it, in pixels: the side it is aligned to, or its middle, and the top of its line
   */
  readonly anchor: IVector2;
}
