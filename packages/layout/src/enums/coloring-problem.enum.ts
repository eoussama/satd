/**
 * @description
 * Why a part of a text is not given a color
 */
export const EColoringProblem = {
  /**
   * @description
   * The game draws no letter of the part
   */
  NO_LETTER: 0,

  /**
   * @description
   * A tilde of the text has no other one that is near enough, and any token that is written would pair with it
   */
  LOOSE_TILDE: 1,

  /**
   * @description
   * The text would be longer than the game takes one
   */
  TOO_LONG: 2,

  /**
   * @description
   * The text would be longer than the client takes one with a key in it
   */
  TOO_LONG_WITH_KEY: 3,

  /**
   * @description
   * The part is to have the color of the TextDraw again, which no token gives, after a token gave another
   */
  NO_WAY_BACK: 4,

  /**
   * @description
   * The game would lose letters of the text: in one with a key in it a letter k between two tokens is taken for a key,
   * and what comes after a token and a button is lost where it is too wide for a line
   */
  LOST_LETTER: 5,
} as const;

export type TColoringProblem = (typeof EColoringProblem)[keyof typeof EColoringProblem];
