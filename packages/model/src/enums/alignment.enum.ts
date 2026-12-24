/**
 * @description
 * The sides a TextDraw's text can be aligned to, numbered as the game numbers them.
 */
export const EAlignment = {
  LEFT: 1,
  CENTER: 2,
  RIGHT: 3,
} as const;

export type TAlignment = (typeof EAlignment)[keyof typeof EAlignment];
