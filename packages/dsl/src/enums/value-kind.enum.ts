/**
 * @description
 * The ways a value is written in a sheet.
 * The first four are also what a named value can hold.
 */
export const ESheetValueKind = {
  /**
   * @description
   * A number, with or without a sign
   */
  NUMBER: "number",

  /**
   * @description
   * A color in hexadecimal digits
   */
  COLOR: "color",

  /**
   * @description
   * A text between double quotes
   */
  TEXT: "text",

  /**
   * @description
   * A word: a keyword or a color name
   */
  WORD: "word",

  /**
   * @description
   * A named value, standing for what it holds
   */
  VARIABLE: "variable",

  /**
   * @description
   * Arithmetic in parentheses, or a variable or parentheses with a sign in front
   */
  ARITHMETIC: "arithmetic",

  /**
   * @description
   * Something that is no value, which sets nothing
   */
  INVALID: "invalid",
} as const;

export type TSheetValueKind = (typeof ESheetValueKind)[keyof typeof ESheetValueKind];
