/**
 * @description
 * What a piece of code is as far as its color goes. What is none of these is in the color of text.
 */
export const ECodeTone = {

  /**
   * @description
   * A comment, of either kind
   */
  COMMENT: "comment",

  /**
   * @description
   * A word the compiler keeps for itself, or a directive
   */
  KEYWORD: "keyword",

  /**
   * @description
   * The name of a function that is called or declared
   */
  FUNCTION: "function",

  /**
   * @description
   * A name that stands for a value: true, false, a constant of the includes, or a name in capitals
   */
  CONSTANT: "constant",

  /**
   * @description
   * A tag, such as the Text of Text:gLogo
   */
  TAG: "tag",

  /**
   * @description
   * A number, whole or with a point
   */
  NUMBER: "number",

  /**
   * @description
   * A string or a character between quotes
   */
  STRING: "string",
} as const;

export type TCodeTone = (typeof ECodeTone)[keyof typeof ECodeTone];
