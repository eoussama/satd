/**
 * @description
 * The statements a sheet is made of.
 * See "Syntax" in docs/dsl.md.
 */
export const ESheetStatementKind = {
  /**
   * @description
   * The name of the document
   */
  NAME: "name",

  /**
   * @description
   * A named value
   */
  DEFINITION: "definition",

  /**
   * @description
   * A palette, which holds named colors
   */
  PALETTE: "palette",

  /**
   * @description
   * A group, which places and dresses the rules in it
   */
  GROUP: "group",

  /**
   * @description
   * A rule, which makes one TextDraw
   */
  RULE: "rule",

  /**
   * @description
   * A declaration, which sets one property of the block it stands in
   */
  DECLARATION: "declaration",
} as const;

export type TSheetStatementKind = (typeof ESheetStatementKind)[keyof typeof ESheetStatementKind];
