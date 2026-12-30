/**
 * @description
 * What a property takes, which is what each of its values has to be.
 * See "What a property takes" in docs/dsl.md.
 */
export const ESheetPropertyKind = {
  /**
   * @description
   * A number the game holds as a 32-bit float
   */
  FLOAT: "float",

  /**
   * @description
   * A number that is held as it is written
   */
  NUMBER: "number",

  /**
   * @description
   * A color
   */
  COLOR: "color",

  /**
   * @description
   * A text
   */
  TEXT: "text",

  /**
   * @description
   * Something that is on or off
   */
  SWITCH: "switch",

  /**
   * @description
   * Who a TextDraw is made for
   */
  SCOPE: "scope",

  /**
   * @description
   * The side a text is aligned to
   */
  ALIGNMENT: "alignment",

  /**
   * @description
   * One of the six fonts, by its number
   */
  FONT: "font",
} as const;

export type TSheetPropertyKind = (typeof ESheetPropertyKind)[keyof typeof ESheetPropertyKind];
