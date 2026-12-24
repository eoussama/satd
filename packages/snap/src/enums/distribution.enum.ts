/**
 * @description
 * The two ways rectangles can be spread along an axis.
 */
export const EDistribution = {
  /**
   * @description
   * The gap between a rectangle and the next is the same all along.
   */
  GAPS: 0,

  /**
   * @description
   * The center of a rectangle and the center of the next are the same distance apart all along.
   */
  CENTERS: 1,
} as const;

export type TDistribution = (typeof EDistribution)[keyof typeof EDistribution];
