/**
 * @description
 * The two sides something stands at in the window, or that a tooltip is aligned to
 */
export const ESide = {

  /**
   * @description
   * The left one
   */
  LEFT: "left",

  /**
   * @description
   * The right one
   */
  RIGHT: "right",
} as const;

export type TSide = (typeof ESide)[keyof typeof ESide];
