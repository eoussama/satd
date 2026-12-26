import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What a call names a TextDraw by, with every name and number in it without its spaces
 */
export interface IPawnUse {

  /**
   * @description
   * The name of the variable
   */
  readonly variable: string;

  /**
   * @description
   * What stands between each pair of square brackets behind it
   */
  readonly indexes: ReadonlyArray<string>;

  /**
   * @description
   * The player the call is for, or null for a call to a global function
   */
  readonly player: TNullable<string>;

  /**
   * @description
   * Which of the indexes are the player the call is for, counted from 0
   */
  readonly players: ReadonlyArray<number>;
}

/**
 * @description
 * Reads the whole number an expression comes to, or null for one the code alone does not tell
 */
export type TPawnNumberReader = (source: string) => TNullable<number>;
