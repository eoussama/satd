/**
 * @description
 * The kinds of the pieces Pawn code is made of, comments and blanks left out
 */
export const EPawnTokenKind = {
  /**
   * @description
   * A name: a variable, a function, a constant, a keyword or a tag
   */
  IDENTIFIER: "identifier",

  /**
   * @description
   * A number, whole or with a point, without the sign that may stand before it
   */
  NUMBER: "number",

  /**
   * @description
   * A string between double quotes, with whatever makes it packed or raw in front
   */
  STRING: "string",

  /**
   * @description
   * A character constant between single quotes
   */
  CHARACTER: "character",

  /**
   * @description
   * Anything else: an operator, a bracket, a comma, a semicolon
   */
  PUNCTUATOR: "punctuator",
} as const;

export type TPawnTokenKind = (typeof EPawnTokenKind)[keyof typeof EPawnTokenKind];
