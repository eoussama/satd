/**
 * @description
 * The flags in the last byte of the header of a texture
 */
export const ETextureFlag = {
  /**
   * @description
   * The texture is meant to have transparency
   */
  ALPHA: 0x01,

  /**
   * @description
   * The texture is a cube map, which holds the levels of six faces.
   * Those of every face are read, and those of the first are kept.
   * The game refuses a cube map that is not flagged as compressed, and the dictionary with it.
   */
  CUBE_MAP: 0x02,

  /**
   * @description
   * The graphics card makes the levels below the first, so the file holds the first alone
   */
  AUTO_MIPMAP: 0x04,

  /**
   * @description
   * The Direct3D format says how the texture is stored, as it does for DXT.
   * Without it the raster format does.
   */
  COMPRESSED: 0x08,
} as const;

export type TTextureFlag = (typeof ETextureFlag)[keyof typeof ETextureFlag];
