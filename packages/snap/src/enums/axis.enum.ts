/**
 * @description
 * The two axes of the plane.
 * Each is named after the field of a point or a rectangle that holds a place on it.
 */
export const EAxis = {
  /**
   * @description
   * The one that runs from left to right, on which a place is an x.
   */
  X: "x",

  /**
   * @description
   * The one that runs from top to bottom, on which a place is a y.
   */
  Y: "y",
} as const;

export type TAxis = (typeof EAxis)[keyof typeof EAxis];
