/**
 * @description
 * Why an edit cannot be written into a sheet, each named after what is wrong with it
 */
export const ESheetEditErrorCode = {
  /**
   * @description
   * The edit names a TextDraw the sheet does not have
   */
  UNKNOWN_TEXTDRAW: "unknown-textdraw",

  /**
   * @description
   * The edit adds a TextDraw under an id the sheet already has
   */
  DUPLICATE_ID: "duplicate-id",

  /**
   * @description
   * The edit puts a TextDraw at a place the order does not have
   */
  INDEX_OUT_OF_RANGE: "index-out-of-range",

  /**
   * @description
   * The edit holds a value a sheet cannot hold: a number that is not finite, a color that is no whole number
   * of 32 bits, or a font, an alignment or a scope there is none of
   */
  INVALID_VALUE: "invalid-value",
} as const;

export type TSheetEditErrorCode = (typeof ESheetEditErrorCode)[keyof typeof ESheetEditErrorCode];
