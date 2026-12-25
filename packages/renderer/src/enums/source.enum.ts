/**
 * @description
 * What a quad takes its texels from. The shader that paints a screen is told by this number.
 */
export const ESource = {
  /**
   * @description
   * Nothing: the quad is one flat color, as a box is, and a button the game has no picture of
   */
  FLAT: 0,

  /**
   * @description
   * A texture of one byte for each texel, its alpha: a font sheet that is white throughout
   */
  ALPHA_MAP: 1,

  /**
   * @description
   * A texture of red, green, blue and alpha: a picture, or a font sheet that is not white
   */
  PICTURE: 2,
} as const;

export type TSource = (typeof ESource)[keyof typeof ESource];
