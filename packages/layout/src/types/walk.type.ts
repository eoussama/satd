import type { TNullable } from "@eoussama/core";
import type { IGlyphQuad } from "@satd/fonts";
import type { TColor } from "@satd/model";



/**
 * @description
 * A byte of a line as the pen comes to it: the glyph it draws, and how far the pen goes on
 */
export interface IStep {

  /**
   * @description
   * The cell of the sheet its glyph is drawn from, or null when it draws none
   */
  readonly cell: TNullable<number>;

  /**
   * @description
   * The part of the sheet that is stretched over the rectangle of the glyph, or null when it draws none
   */
  readonly texture: TNullable<IGlyphQuad>;

  /**
   * @description
   * The color the line itself draws the glyph in. A copy draws it in the background color.
   */
  readonly color: TColor;

  /**
   * @description
   * How high the rectangle of the glyph is, in pixels
   */
  readonly height: number;

  /**
   * @description
   * How much of the width of its cell the glyph takes, where 1 is all of it
   */
  readonly share: number;

  /**
   * @description
   * How far the pen moves for the byte, in pixels
   */
  readonly advance: number;
}

/**
 * @description
 * A line of a text as it is wherever it stands
 */
export interface IWalk {

  /**
   * @description
   * The bytes of the line
   */
  readonly bytes: ReadonlyArray<number>;

  /**
   * @description
   * The color the line starts in
   */
  readonly color: TColor;

  /**
   * @description
   * What the pen comes to along the line, tokens left out. It is null for a line whose glyphs do not follow from its bytes
   * and its color alone, or that draws more than glyphs: one with a button, one with no byte at all, for which the game
   * prints a glyph or not by where the line stands in its font buffer, and one of a font the game has no sheet for.
   */
  readonly steps: TNullable<ReadonlyArray<IStep>>;
}
