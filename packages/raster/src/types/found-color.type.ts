import type { TNullable } from "@eoussama/core";
import type { TCommandKind } from "@satd/layout";
import type { TColor } from "@satd/model";



/**
 * @description
 * What one command of a display list has at one pixel, by itself
 */
export interface IReadCommand {

  /**
   * @description
   * How much of the pixel it covers, from 0 for nothing to 255 for all of it
   */
  readonly cover: number;

  /**
   * @description
   * Whether it is painted with no blending, whatever its alpha says
   */
  readonly isSolid: boolean;

  /**
   * @description
   * Its color there, before it is blended over anything
   */
  readonly color: TColor;
}

/**
 * @description
 * The color of what is on top at a pixel of a screen
 */
export interface IFoundColor {

  /**
   * @description
   * The id of the TextDraw it is of
   */
  readonly textdrawId: string;

  /**
   * @description
   * What of the TextDraw it is: its box, a letter, a button, or its picture
   */
  readonly kind: TCommandKind;

  /**
   * @description
   * Which letter it is of all the game draws for the TextDraw, counted from 0 in the order they are painted, or null for anything else.
   * The letters of a shadow and of an outline are among them, before those of the line.
   */
  readonly glyph: TNullable<number>;

  /**
   * @description
   * The color, alpha included: the one a letter and a box were given, and that of the texel times the tint of a picture
   */
  readonly color: TColor;
}
