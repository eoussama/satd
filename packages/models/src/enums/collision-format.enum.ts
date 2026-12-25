/**
 * @description
 * The forms a collision model can be written in, each named by the tag it starts with.
 * The first is the form of the earlier games, which keeps its bounds in another order than the other three.
 */
export const ECollisionFormat = {
  /**
   * @description
   * The form of the earlier games
   */
  COLL: "COLL",

  /**
   * @description
   * The second form
   */
  COL2: "COL2",

  /**
   * @description
   * The third form, which almost every collision model of San Andreas is in
   */
  COL3: "COL3",

  /**
   * @description
   * The fourth form
   */
  COL4: "COL4",
} as const;

export type TCollisionFormat = (typeof ECollisionFormat)[keyof typeof ECollisionFormat];
