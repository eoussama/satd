/**
 * @description
 * What can be wrong with the text of a sheet, each named after what is wrong.
 * See "Problems" in docs/dsl.md.
 */
export const ESheetProblemCode = {
  /**
   * @description
   * Characters that start no token, such as an exclamation mark. A run of them is one problem, and is skipped.
   */
  UNEXPECTED_CHARACTER: "unexpected-character",

  /**
   * @description
   * A text has no closing quote on its line. It holds what stands up to the end of the line.
   */
  UNTERMINATED_TEXT: "unterminated-text",

  /**
   * @description
   * A comment that starts with a slash and an asterisk is never closed. It ends with its own line.
   */
  UNTERMINATED_COMMENT: "unterminated-comment",

  /**
   * @description
   * A backslash in a text stands before something that is no escape. It is kept as a backslash.
   */
  INVALID_ESCAPE: "invalid-escape",

  /**
   * @description
   * A number runs into a letter, a digit, an underscore, a point or a percent sign, as 12px does. It sets nothing.
   */
  INVALID_NUMBER: "invalid-number",

  /**
   * @description
   * A color has a count of digits no color has, or digits that are not hexadecimal. It sets nothing.
   */
  INVALID_COLOR: "invalid-color",

  /**
   * @description
   * A text stands between single quotes. It sets nothing.
   */
  INVALID_TEXT: "invalid-text",

  /**
   * @description
   * A line starts nothing a sheet has. It is skipped.
   */
  INVALID_STATEMENT: "invalid-statement",

  /**
   * @description
   * What stands before an opening brace is not one word or one text.
   * The rule is made all the same, named by what stands there. In a palette, a name no color can have, whose definition sets nothing.
   */
  INVALID_NAME: "invalid-name",

  /**
   * @description
   * A property or a variable has no colon after it. Its line is skipped.
   */
  EXPECTED_COLON: "expected-colon",

  /**
   * @description
   * No value stands where one must: after a colon, after the at-word of the document's name, or beside a comma.
   */
  EXPECTED_VALUE: "expected-value",

  /**
   * @description
   * A group or a palette has no opening brace. Its line is skipped.
   */
  EXPECTED_BLOCK: "expected-block",

  /**
   * @description
   * A closing brace is missing. The block is closed where the next one starts, or at the end of the text.
   */
  UNCLOSED_BLOCK: "unclosed-block",

  /**
   * @description
   * A closing brace closes nothing. It is skipped.
   */
  UNEXPECTED_CLOSE: "unexpected-close",

  /**
   * @description
   * A second declaration starts on the line of another with no semicolon between them. Both are read.
   */
  MISSING_SEMICOLON: "missing-semicolon",

  /**
   * @description
   * An at-word is none a sheet has, or the one that names the document is given a block.
   * One with a block is read as a group, and any other is skipped.
   */
  UNKNOWN_AT_RULE: "unknown-at-rule",

  /**
   * @description
   * A declaration stands outside every block, or a definition, a palette or the name of the document inside one.
   * Its line is skipped, and a palette with its block.
   */
  MISPLACED_STATEMENT: "misplaced-statement",

  /**
   * @description
   * Groups or parentheses are nested deeper than a sheet allows.
   * Such a group gives its rules nothing, and such parentheses give no value.
   */
  TOO_DEEP: "too-deep",

  /**
   * @description
   * A sheet has more palettes, or a palette more colors, than a document holds. The ones beyond that are not read.
   */
  TOO_MANY: "too-many",

  /**
   * @description
   * A property is none a sheet has. Its declaration sets nothing.
   */
  UNKNOWN_PROPERTY: "unknown-property",

  /**
   * @description
   * A property stands where it cannot: the origin in a rule, or the position or the id in a group.
   * Its declaration sets nothing.
   */
  MISPLACED_PROPERTY: "misplaced-property",

  /**
   * @description
   * A property is written twice in one block. The later one counts.
   */
  DUPLICATE_PROPERTY: "duplicate-property",

  /**
   * @description
   * A variable has no value: nothing defines it, or what defines it could not be read. It sets nothing.
   */
  UNKNOWN_VARIABLE: "unknown-variable",

  /**
   * @description
   * A variable is the name of a color in more than one palette, and does not say of which. It sets nothing.
   */
  AMBIGUOUS_VARIABLE: "ambiguous-variable",

  /**
   * @description
   * A variable is defined a second time, a color of a palette is, or the document is named a second time. The later one counts.
   */
  DUPLICATE_DEFINITION: "duplicate-definition",

  /**
   * @description
   * A rule is given an id that a TextDraw above it has. It takes the id its name gives.
   */
  DUPLICATE_ID: "duplicate-id",

  /**
   * @description
   * A word stands right before parentheses, as a function of CSS does. A sheet has none, and it sets nothing.
   */
  UNKNOWN_FUNCTION: "unknown-function",

  /**
   * @description
   * A property is given fewer values than it takes, or more.
   * The ones that are there are used, and none too many is read.
   */
  WRONG_VALUE_COUNT: "wrong-value-count",

  /**
   * @description
   * A value is not of the kind its property takes, or is a word, a color name or a font there is none of.
   * It sets nothing.
   */
  INVALID_VALUE: "invalid-value",

  /**
   * @description
   * A number is not finite once it is computed, or once it is brought to the float32 its field holds.
   * It sets nothing.
   */
  NON_FINITE_NUMBER: "non-finite-number",

  /**
   * @description
   * An operator stands outside parentheses. Its declaration sets nothing.
   */
  ARITHMETIC_OUTSIDE_PARENTHESES: "arithmetic-outside-parentheses",

  /**
   * @description
   * What stands in parentheses is no arithmetic, or a parenthesis is not closed or closes nothing.
   * It sets nothing.
   */
  INVALID_EXPRESSION: "invalid-expression",

  /**
   * @description
   * Two values touch, with neither a blank nor a comma between them. Both are read.
   */
  MISSING_SEPARATOR: "missing-separator",

  /**
   * @description
   * A group says that it is ready-made, and not all of what that takes: what it is, where it is and for what screen. Nothing of it is drawn.
   */
  INCOMPLETE_PIECE: "incomplete-piece",

  /**
   * @description
   * A group says all of what something ready-made takes and has nothing in it. Its parts are written by whoever takes in the text, and not as it is typed. Nothing of it is drawn.
   */
  PARTLESS_PIECE: "partless-piece",
} as const;

export type TSheetProblemCode = (typeof ESheetProblemCode)[keyof typeof ESheetProblemCode];
