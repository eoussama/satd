/**
 * @description
 * What a dictionary is next to the stock fonts.txd, going by what its headers say
 */
export const EFontDictionaryKind = {
  /**
   * @description
   * It lacks one of the two sheets, so it is not a fonts.txd
   */
  NOT_FONTS: "not-fonts",

  /**
   * @description
   * It has the two sheets, and something of it is not as in the stock file:
   * another texture, a size, a format. The game draws with it all the same.
   */
  MODIFIED: "modified",

  /**
   * @description
   * It has the two sheets and nothing else, with every name, size and format of the stock file
   */
  STOCK: "stock",
} as const;

export type TFontDictionaryKind = (typeof EFontDictionaryKind)[keyof typeof EFontDictionaryKind];
