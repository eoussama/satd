/**
 * @description
 * What can be wrong with what a surface is made from, each named after what is wrong
 */
export const ERasterErrorCode = {
  /**
   * @description
   * A width or a height is not a whole number from 1 to 16384
   */
  INVALID_SIZE: "invalid-size",

  /**
   * @description
   * A surface does not hold 4 bytes for each pixel of its width and its height
   */
  INVALID_PIXELS: "invalid-pixels",

  /**
   * @description
   * The number of times a surface is to be enlarged is not a whole number from 1 up
   */
  INVALID_SCALE: "invalid-scale",

  /**
   * @description
   * The column or the row a surface is to be laid at is not a whole number
   */
  INVALID_PLACE: "invalid-place",
} as const;

export type TRasterErrorCode = (typeof ERasterErrorCode)[keyof typeof ERasterErrorCode];
