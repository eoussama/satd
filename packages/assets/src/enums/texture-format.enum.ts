/**
 * @description
 * The layouts the data of a texture can be in, each of which is decoded in its own way
 */
export const ETextureFormat = {
  /**
   * @description
   * Blocks of 4 by 4 pixels in 8 bytes, with at most one bit of alpha
   */
  DXT1: "dxt1",

  /**
   * @description
   * DXT3 whose color was multiplied by its alpha
   */
  DXT2: "dxt2",

  /**
   * @description
   * Blocks of 4 by 4 pixels in 16 bytes, with 4 bits of alpha for each pixel
   */
  DXT3: "dxt3",

  /**
   * @description
   * DXT5 whose color was multiplied by its alpha
   */
  DXT4: "dxt4",

  /**
   * @description
   * Blocks of 4 by 4 pixels in 16 bytes, with alpha blended between two values
   */
  DXT5: "dxt5",

  /**
   * @description
   * 4 bytes for each pixel: blue, green, red and alpha
   */
  RGBA_8888: "8888",

  /**
   * @description
   * 4 bytes for each pixel: blue, green, red and one that is unused
   */
  RGB_888: "888",

  /**
   * @description
   * 2 bytes for each pixel: 5 bits of red, 6 of green and 5 of blue
   */
  RGB_565: "565",

  /**
   * @description
   * 2 bytes for each pixel: 5 bits each of red, green and blue
   */
  RGB_555: "555",

  /**
   * @description
   * 2 bytes for each pixel: 1 bit of alpha and 5 bits each of red, green and blue
   */
  RGBA_1555: "1555",

  /**
   * @description
   * 2 bytes for each pixel: 4 bits each of alpha, red, green and blue
   */
  RGBA_4444: "4444",

  /**
   * @description
   * 1 byte for each pixel, a gray level
   */
  LUMINANCE_8: "luminance-8",

  /**
   * @description
   * 1 byte for each pixel, the number of one of the 256 colors of a palette
   */
  PALETTE_8: "palette-8",
} as const;

export type TTextureFormat = (typeof ETextureFormat)[keyof typeof ETextureFormat];
