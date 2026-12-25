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
   * A key token, ~k~, is not followed by the name of an action the game knows, between tildes.
   * The game takes the token and the byte after it out of the text and leaves the rest, such as JUMP~ of ~k~~JUMP~.
   * A tilde left without its partner makes the game read past the end of the text.
   */
  UNKNOWN_KEY_ACTION: "unknown-key-action",

  /**
   * @description
   * A new line token is longer than ~n~: it is written so, such as ~new~, or the game puts the name of a key in it.
   * The game reads it as a new line all the same, and takes it to be three bytes long where it ends the line:
   * the line is cut in the wrong place.
   */
  NEW_LINE_TOKEN_TOO_LONG: "new-line-token-too-long",

  /**
   * @description
   * A button token is longer than three bytes: it is written so, such as ~up~ for ~u~,
   * or the game puts the name of a key in it.
   * The game draws the button all the same. Where a line wraps at it, the game steps back three bytes to take
   * the button to the next line, and lands inside the token: the tilde that closed it is left without its partner,
   * which makes the game read past the end of the text.
   */
  BUTTON_TOKEN_TOO_LONG: "button-token-too-long",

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

  /**
   * @description
   * A sprite's text has no colon between its library and its texture.
   * The game loads no texture, and the sprite is not drawn.
   */
  SPRITE_WITHOUT_COLON: "sprite-without-colon",

  /**
   * @description
   * A sprite's text is 64 characters or longer.
   * The game loads no texture, and the sprite is not drawn.
   */
  SPRITE_TEXT_TOO_LONG: "sprite-text-too-long",

  /**
   * @description
   * A sprite's text holds a slash or a backslash.
   * The game loads no texture, and the sprite is not drawn.
   */
  SPRITE_WITH_SLASH: "sprite-with-slash",

  /**
   * @description
   * A sprite's library has a name longer than the 10 characters the game tells libraries apart by.
   * Another library that starts with the same 10 is the same one to the game, which draws from the one it loaded first.
   */
  SPRITE_LIBRARY_TOO_LONG: "sprite-library-too-long",

  /**
   * @description
   * A selectable TextDraw has a text size that leaves nothing to click.
   * The game clicks text aligned to the left from its x to the x of its text size,
   * and text aligned to the right over as much on the other side of its x.
   * It clicks centered text, a sprite or a model preview over its text size.
   */
  NOT_CLICKABLE: "not-clickable",

  /**
   * @description
   * A number is infinite, or is not a number at all.
   * Neither Pawn code nor a saved document can hold it.
   */
  NON_FINITE_NUMBER: "non-finite-number",

  /**
   * @description
   * A color is not a whole number from 0 to 0xFFFFFFFF.
   * A saved document cannot hold it.
   */
  INVALID_COLOR: "invalid-color",

  /**
   * @description
   * A number the game keeps in 8 or 16 bits is not a whole number that fits in them:
   * the shadow and the outline from -128 to 127, a model preview's model and vehicle colors from -32768 to 32767.
   * The game keeps the bits that fit, which make another number.
   */
  NUMBER_OUT_OF_RANGE: "number-out-of-range",

  /**
   * @description
   * A TextDraw has the id of one before it in the document, so the editor cannot tell the two apart.
   */
  DUPLICATE_ID: "duplicate-id",

  /**
   * @description
   * A TextDraw has a name no Pawn variable can have, and its name is the variable it is exported as.
   * A name is made of the letters a to z in either case, digits, underscores and at signs. It starts with a letter
   * or an underscore, is 31 characters long at most, and is neither an underscore alone nor a name Pawn has a use
   * for already, such as new or true. The compiler stops at any other name, or cuts it.
   */
  INVALID_NAME: "invalid-name",

  /**
   * @description
   * A TextDraw has the name of another, so the two would be exported as one Pawn variable.
   * In a document it is told of the one that comes after the other. Where a name is checked for a TextDraw,
   * it is told when any other TextDraw of the document has that name.
   */
  DUPLICATE_NAME: "duplicate-name",

  /**
   * @description
   * A document has more than 2048 global TextDraws.
   * The server creates no more than that.
   */
  TOO_MANY_GLOBAL_TEXTDRAWS: "too-many-global-textdraws",

  /**
   * @description
   * A document has more than 256 per-player TextDraws.
   * The server creates no more than that for one player.
   */
  TOO_MANY_PLAYER_TEXTDRAWS: "too-many-player-textdraws",

  /**
   * @description
   * A document has more than 200 sprites and model previews together.
   * The game holds no more textures than that at once, so it cannot draw them all while they are all shown.
   */
  TOO_MANY_TEXTURES: "too-many-textures",
} as const;

export type TIssueCode = (typeof EIssueCode)[keyof typeof EIssueCode];
