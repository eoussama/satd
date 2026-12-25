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
} as const;

export type TRasterErrorCode = (typeof ERasterErrorCode)[keyof typeof ERasterErrorCode];
