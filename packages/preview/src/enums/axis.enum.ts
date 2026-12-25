/**
 * @description
 * The three axes of the game's world, numbered as the engine numbers them when the client asks it for a turn:
 * x points east, y north and z up
 */
export const EAxis = {
  X: 0,
  Y: 1,
  Z: 2,
} as const;

export type TAxis = (typeof EAxis)[keyof typeof EAxis];
