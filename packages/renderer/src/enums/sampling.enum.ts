/**
 * @description
 * How a quad reads its texture where that differs from the usual, as bits that are added up.
 * The usual is the linear filter, with the read held at the edge of the texture.
 */
export const ESampling = {
  /**
   * @description
   * The texture is read from the nearest texel alone, not between four
   */
  NEAREST: 1,

  /**
   * @description
   * Past its edge the texture is read around to its other side
   */
  WRAP: 2,
} as const;

export type TSampling = (typeof ESampling)[keyof typeof ESampling];
