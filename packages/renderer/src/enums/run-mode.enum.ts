/**
 * @description
 * How the quads of a run read their texture and are blended, as bits that are added up.
 * The usual is the linear filter, with the read held at the edge of the texture, in a color that replaces what lies behind it.
 */
export const ERunMode = {
  /**
   * @description
   * They are blended over what lies behind them by their alpha
   */
  BLENDED: 1,

  /**
   * @description
   * Past its edge the texture is read around to its other side
   */
  WRAP: 2,

  /**
   * @description
   * The texture is read from the nearest texel alone, not between four
   */
  NEAREST: 4,
} as const;

export type TRunMode = (typeof ERunMode)[keyof typeof ERunMode];
