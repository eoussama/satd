/**
 * @description
 * What of the document is written as Pawn code
 */
export const EReach = {

  /**
   * @description
   * Every TextDraw
   */
  ALL: "all",

  /**
   * @description
   * The selected ones, or every one while nothing is selected
   */
  SELECTED: "selected",
} as const;

export type TReach = (typeof EReach)[keyof typeof EReach];
