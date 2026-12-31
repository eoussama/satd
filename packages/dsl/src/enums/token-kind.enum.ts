/**
 * @description
 * The kinds of the pieces a sheet is made of, blanks left out.
 * See "Tokens" in docs/dsl.md.
 */
export const ESheetTokenKind = {
  /**
   * @description
   * A property, a keyword, a color name or a name: a letter or an underscore, then letters, digits, underscores and hyphens
   */
  WORD: "word",

  /**
   * @description
   * A named value: a dollar sign, a letter or an underscore, then letters, digits and underscores.
   * One that is a color of a palette can have the word of that palette and a point before its name.
   */
  VARIABLE: "variable",

  /**
   * @description
   * An at sign and a word, as the one that opens a group
   */
  AT_WORD: "at-word",

  /**
   * @description
   * A number, without the sign that may stand before it
   */
  NUMBER: "number",

  /**
   * @description
   * A color in hexadecimal digits, after a hash or after 0x
   */
  COLOR: "color",

  /**
   * @description
   * A text between double quotes
   */
  TEXT: "text",

  /**
   * @description
   * A brace, a colon, a semicolon, a comma, a parenthesis or an operator
   */
  PUNCTUATION: "punctuation",

  /**
   * @description
   * A comment, which is a blank to everything but an editor that colors it
   */
  COMMENT: "comment",

  /**
   * @description
   * Something that is none of the others: a number or a color that cannot be read, or a text between single quotes
   */
  INVALID: "invalid",
} as const;

export type TSheetTokenKind = (typeof ESheetTokenKind)[keyof typeof ESheetTokenKind];
