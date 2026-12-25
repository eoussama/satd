import type { TColor } from "@satd/model";



/**
 * @description
 * A color with the name the open.mp documentation has for it
 */
export interface INamedColor {

  /**
   * @description
   * What the color is called
   */
  readonly name: string;

  /**
   * @description
   * The color
   */
  readonly color: TColor;
}

/**
 * @description
 * A color a text can switch to, with the tokens that switch to it
 */
export interface ITextColor {

  /**
   * @description
   * What the color is called
   */
  readonly name: string;

  /**
   * @description
   * What to write in the text in front of what is to have the color
   */
  readonly tokens: string;
}
