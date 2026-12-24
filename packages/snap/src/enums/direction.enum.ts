/**
 * @description
 * The four ways a position can be nudged.
 */
export const EDirection = {
  LEFT: 0,
  RIGHT: 1,
  UP: 2,
  DOWN: 3,
} as const;

export type TDirection = (typeof EDirection)[keyof typeof EDirection];
