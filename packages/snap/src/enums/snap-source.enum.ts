/**
 * @description
 * What a candidate to snap to can come from.
 */
export const ESnapSource = {
  /**
   * @description
   * Another rectangle, which gives its sides and its centers.
   */
  RECT: 0,

  /**
   * @description
   * The frame, such as the game's screen, which gives its edges and its centers.
   */
  FRAME: 1,

  /**
   * @description
   * A guide the user laid down. It goes before anything else that is as near.
   */
  GUIDE: 2,
} as const;

export type TSnapSource = (typeof ESnapSource)[keyof typeof ESnapSource];
