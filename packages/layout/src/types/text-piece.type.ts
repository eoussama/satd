import type { TNullable } from "@eoussama/core";

import type { IGlyphRun } from "./glyph-run.type.ts";



/**
 * @description
 * Prints of a text that follow one another with the font buffer not emptied in between
 */
export interface ITextPiece {

  /**
   * @description
   * Whether the game empties its font buffer right before it writes the first of them
   */
  readonly emptiesBuffer: boolean;

  /**
   * @description
   * The first of the prints, counted from 0 for the first print of the text
   */
  readonly from: number;

  /**
   * @description
   * The print after the last of them
   */
  readonly to: number;

  /**
   * @description
   * The glyphs they draw, or null when they draw none, and for a text that is printed line by line
   */
  readonly run: TNullable<IGlyphRun>;
}
