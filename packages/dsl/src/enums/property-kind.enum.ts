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

  /**
   * @description
   * The names of properties of a TextDraw, in one text
   */
  PROPERTIES: "properties",

  /**
   * @description
   * The ids of parts of a prefab, in one text
   */
  PARTS: "parts",

  /**
   * @description
   * What something ready-made is, as a word, and the version of the recipe it is made with, as a number
   */
  PIECE: "piece",

  /**
   * @description
   * What something ready-made is set to: the name of each setting as a text, and what it is set to after it, for as many as there are
   */
  SETTINGS: "settings",

  /**
   * @description
   * The names of settings of a prefab between double quotes, each with what a copy was given for it behind it
   */
  GIVEN: "given",
} as const;

export type TSheetPropertyKind = (typeof ESheetPropertyKind)[keyof typeof ESheetPropertyKind];
