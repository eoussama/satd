/**
 * @description
 * The six lines rectangles can be aligned on: three from left to right, three from top to bottom.
 */
export const ERectAlignment = {
  LEFT: 0,
  CENTER: 1,
  RIGHT: 2,
  TOP: 3,
  MIDDLE: 4,
  BOTTOM: 5,
} as const;

export type TRectAlignment = (typeof ERectAlignment)[keyof typeof ERectAlignment];
