/**
 * @description
 * The eight handles a rectangle is resized by: one at each corner and one in the middle of each side,
 * numbered clockwise from the top left corner.
 */
export const EHandle = {
  TOP_LEFT: 0,
  TOP: 1,
  TOP_RIGHT: 2,
  RIGHT: 3,
  BOTTOM_RIGHT: 4,
  BOTTOM: 5,
  BOTTOM_LEFT: 6,
  LEFT: 7,
} as const;

export type THandle = (typeof EHandle)[keyof typeof EHandle];
