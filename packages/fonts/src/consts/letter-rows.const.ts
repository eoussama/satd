import type { TTextFont } from "@satd/model";



/**
 * @description
 * Where the letters of a font stand in the cell of the sheet each is drawn from, in rows from its top. A cell is CELL_HEIGHT rows high, and ten times the letter size on the screen.
 */
export interface ILetterRows {

  /**
   * @description
   * Where capitals begin
   */
  readonly top: number;

  /**
   * @description
   * Where they end, which is the line the letters stand on
   */
  readonly base: number;

  /**
   * @description
   * Where a letter ends that goes below the line, such as g
   */
  readonly below: number;
}

/**
 * @description
 * Where the letters of each font stand, measured on the sheets of the game
 */
export const LETTER_ROWS: Readonly<Record<TTextFont, ILetterRows>> = {
  0: { top: 8, base: 35, below: 40 },
  1: { top: 9, base: 29.5, below: 35 },
  2: { top: 11, base: 29.5, below: 31 },
  3: { top: 8, base: 31.5, below: 34 },
};
