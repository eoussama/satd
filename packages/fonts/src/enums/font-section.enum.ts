/**
 * @description
 * The section names of data/fonts.dat.
 * The game matches the first word of a line against them exactly, capitals and brackets included.
 */
export const EFontSection = {
  /**
   * @description
   * The next line holds the number of fonts, which the game reads and does nothing with
   */
  TOTAL_FONTS: "[TOTAL_FONTS]",

  /**
   * @description
   * The next line holds the number of the table that the sections after it fill
   */
  FONT_ID: "[FONT_ID]",

  /**
   * @description
   * The next 26 lines hold 8 numbers each: the 208 proportional widths, in order
   */
  PROP: "[PROP]",

  /**
   * @description
   * The next line holds the unproportional width
   */
  UNPROP: "[UNPROP]",

  /**
   * @description
   * The next line holds the replacement space value
   */
  REPLACEMENT_SPACE_CHAR: "[REPLACEMENT_SPACE_CHAR]",
} as const;

export type TFontSection = (typeof EFontSection)[keyof typeof EFontSection];
