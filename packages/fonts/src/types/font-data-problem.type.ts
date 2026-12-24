import type { TNullable } from "@eoussama/core";



/**
 * @description
 * One thing wrong with a fonts.dat, and where it is
 */
export interface IFontDataProblem {

  /**
   * @description
   * The line of the file the problem is on, counted from 1.
   * It is null when the problem is with the file as a whole, such as a section it does not have.
   */
  readonly line: TNullable<number>;

  /**
   * @description
   * What was expected there, in plain words
   */
  readonly message: string;
}
