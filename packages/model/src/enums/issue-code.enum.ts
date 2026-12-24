/**
 * @description
 * What can be wrong with a TextDraw or a document, each named after the rule it breaks.
 */
export const EIssueCode = {
  /**
   * @description
   * The text is 800 bytes or longer.
   * open.mp cuts it to 799, and the game shows nothing of a TextDraw it receives with a longer text.
   */
  TEXT_TOO_LONG: "text-too-long",

  /**
   * @description
   * The text has an odd number of tildes, so one of them opens a pair that nothing closes.
   * The game shows "Error: unmatched tilde" in place of the text.
   */
  UNMATCHED_TILDE: "unmatched-tilde",

  /**
   * @description
   * A pair of tildes holds more than 23 characters.
   * The game shows "Error: unmatched tilde" in place of the text.
   */
  TILDE_CODE_TOO_LONG: "tilde-code-too-long",

  /**
   * @description
   * The text holds a key token, such as ~k~~PED_SPRINT~, and is longer than 255 bytes.
   * The game shows "Error: can't use k-codes in long string" in place of the text.
   */
  KEY_TOKEN_IN_LONG_TEXT: "key-token-in-long-text",

  /**
   * @description
   * The text is empty, or is only spaces, which open.mp strips from the end of a text.
   * The game draws nothing of an empty text, the box included.
   */
  EMPTY_TEXT: "empty-text",

  /**
   * @description
   * The text starts with an asterisk.
   * The game draws nothing of such a text, the box included.
   */
  LEADING_ASTERISK: "leading-asterisk",

  /**
   * @description
   * The text holds a color written as {RRGGBB}, which colors chat messages and dialogs.
   * It does not color a TextDraw, where a token such as ~r~ does.
   */
  EMBEDDED_COLOR: "embedded-color",
} as const;

export type TIssueCode = (typeof EIssueCode)[keyof typeof EIssueCode];
