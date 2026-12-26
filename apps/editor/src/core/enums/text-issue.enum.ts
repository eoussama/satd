/**
 * @description
 * What there is to say of the text of a TextDraw that the model package does not know, each named after what it is.
 * They go by what the editor writes of a text (core/textdraw/sent.helper.ts), and by the characters the game's fonts have.
 */
export const ETextIssue = {

  /**
   * @description
   * There are spaces at the end of the text, which are left out of what is written
   */
  SPACE_AT_END: "text-space-at-end",

  /**
   * @description
   * There is nothing in the text but spaces, or nothing at all, and it is written as a blank line
   */
  NOTHING_IN_IT: "text-nothing-in-it",

  /**
   * @description
   * A line of a centered or right aligned text stands beside the others, for a space that is or is not at its end
   */
  LINE_ASIDE: "text-line-aside",

  /**
   * @description
   * There are characters in the text the game has none for, which are left out of what is drawn and written
   */
  UNKNOWN_CHARACTER: "text-unknown-character",
} as const;

export type TTextIssue = (typeof ETextIssue)[keyof typeof ETextIssue];
