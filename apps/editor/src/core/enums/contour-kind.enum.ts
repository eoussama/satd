/**
 * @description
 * The two shapes everything ready-made is drawn with, which the outline view draws as one line around all of them
 */
export const EContourKind = {

  /**
   * @description
   * A plain rectangle
   */
  FLAT: "flat",

  /**
   * @description
   * A disc
   */
  DISC: "disc",
} as const;

export type TContourKind = (typeof EContourKind)[keyof typeof EContourKind];
