/**
 * @description
 * The two sides of the stage a panel can stand at
 */
export const ESide = {

  /**
   * @description
   * Left of the stage
   */
  LEFT: "left",

  /**
   * @description
   * Right of the stage
   */
  RIGHT: "right",
} as const;

export type TSide = (typeof ESide)[keyof typeof ESide];
