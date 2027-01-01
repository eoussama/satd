import type { TTextColor } from "../enums/index.ts";



/**
 * @description
 * A color the tokens of a text can write: one of the game's seven, and how many times it is made lighter
 */
export interface ITextShade {

  /**
   * @description
   * The color
   */
  readonly color: TTextColor;

  /**
   * @description
   * How many lighter tokens follow that of the color, 0 for none
   */
  readonly lighter: number;
}
