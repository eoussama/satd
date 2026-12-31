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
   * The edit names a group the sheet does not have
   */
  UNKNOWN_GROUP: "unknown-group",

  /**
   * @description
   * The edit adds a TextDraw or a group under an id another has already, or gives two palettes one, or two colors of a palette
   */
  DUPLICATE_ID: "duplicate-id",

  /**
   * @description
   * The edit puts a TextDraw at a place the order does not have, or away from the group it is to be in
   */
  INDEX_OUT_OF_RANGE: "index-out-of-range",

  /**
   * @description
   * The edit makes a group of nothing, or one that would have groups stand deeper in one another than they can
   */
  CANNOT_GROUP: "cannot-group",

  /**
   * @description
   * The edit holds a value a sheet cannot hold: a number that is not finite, a color that is no whole number
   * of 32 bits, or a font, an alignment or a scope there is none of. Or a palette has a color under a name none can have,
   * or that another of it has, or there are more than a sheet holds.
   */
  INVALID_VALUE: "invalid-value",
} as const;

export type TSheetEditErrorCode = (typeof ESheetEditErrorCode)[keyof typeof ESheetEditErrorCode];
