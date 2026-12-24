/**
 * @description
 * The flags of a raster format, which are the bits above its pixel format
 */
export const ERasterFlag = {
  /**
   * @description
   * The levels below the first were made from it automatically
   */
  AUTO_MIPMAP: 0x1000,

  /**
   * @description
   * The texture has a palette of 256 colors, and its pixels are numbers of them
   */
  PALETTE_8: 0x2000,

  /**
   * @description
   * The texture has a palette of 16 colors.
   * The game cannot read such a texture.
   */
  PALETTE_4: 0x4000,

  /**
   * @description
   * The texture has levels below the first
   */
  MIPMAP: 0x8000,
} as const;

export type TRasterFlag = (typeof ERasterFlag)[keyof typeof ERasterFlag];
