import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What a font makes of one byte of text: where the pen's move is read, and what is drawn.
 * The two are the same slot but for the exclamation mark of font 3.
 */
export interface IGlyph {

  /**
   * @description
   * The slot the width is read at, from 0 to 255.
   * A slot from 208 on is past the 208 widths of a table, and the game reads what lies after them.
   */
  readonly slot: number;

  /**
   * @description
   * The cell of the sheet that is drawn, or null when nothing is drawn.
   * A number from 208 on is no cell of the sheet: the game draws a rectangle all the same, from below the sheet.
   */
  readonly cell: TNullable<number>;
}
