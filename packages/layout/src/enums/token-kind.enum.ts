/**
 * @description
 * What a token of a text does.
 * A token is a tilde, some bytes and a closing tilde, and the first of those bytes alone decides which it is.
 */
export const ETokenKind = {
  /**
   * @description
   * Gives the text one of the game's seven colors from there on, such as ~r~
   */
  COLOR: 0,

  /**
   * @description
   * Makes the color the text has at that point lighter: ~h~
   */
  LIGHTER: 1,

  /**
   * @description
   * Ends the line: ~n~
   */
  NEW_LINE: 2,

  /**
   * @description
   * Draws the picture of a button of a gamepad where a glyph would be, such as ~u~
   */
  BUTTON: 3,

  /**
   * @description
   * Does nothing. Every other first byte gives such a token, and so do two tildes with nothing between them.
   */
  SKIPPED: 4,
} as const;

export type TTokenKind = (typeof ETokenKind)[keyof typeof ETokenKind];
