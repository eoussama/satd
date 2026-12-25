/**
 * @description
 * How much the editor has of one of the things it reads of a game folder
 */
export const EGamePartState = {

  /**
   * @description
   * Every file of it was found, and can be used
   */
  FOUND: "found",

  /**
   * @description
   * Some of its files were found and others are missing
   */
  PARTIAL: "partial",

  /**
   * @description
   * None of its files was found
   */
  MISSING: "missing",

  /**
   * @description
   * Its file was found and is not one the game could use
   */
  BROKEN: "broken",
} as const;

export type TGamePartState = (typeof EGamePartState)[keyof typeof EGamePartState];
