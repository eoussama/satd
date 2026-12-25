/**
 * @description
 * The buttons of a gamepad a token can draw, numbered as the game numbers them.
 * On PC the game has a picture for the first four only. It draws the other ten as plain squares.
 */
export const EButton = {
  UP: 1,
  DOWN: 2,
  LEFT: 3,
  RIGHT: 4,
  CROSS: 5,
  CIRCLE: 6,
  SQUARE: 7,
  TRIANGLE: 8,
  L1: 9,
  L2: 10,
  L3: 11,
  R1: 12,
  R2: 13,
  R3: 14,
} as const;

export type TButton = (typeof EButton)[keyof typeof EButton];
