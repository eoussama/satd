/**
 * @description
 * How far below the top of its line the picture of a button starts, in pixels at a scale of 1 down
 */
export const BUTTON_TOP = 2;

/**
 * @description
 * How far below the top of its line the picture of a button ends, in pixels at a scale of 1 down
 */
export const BUTTON_BOTTOM = 19;

/**
 * @description
 * The width of the picture of a button, in pixels at a scale of 1 down.
 * The scale across plays no part in it, so the picture is as wide as it is high.
 */
export const BUTTON_WIDTH = 17;

/**
 * @description
 * The one direction the copy that makes a shadow is shifted in: to the right and down, by the size of the shadow
 */
export const SHADOW_DIRECTIONS: ReadonlyArray<readonly [across: number, down: number]> = [
  [1, 1],
];

/**
 * @description
 * The eight directions the copies that make an outline are shifted in, by the size of the outline,
 * in the order the game prints them: the four corners, then the two sides, then below and above
 */
export const OUTLINE_DIRECTIONS: ReadonlyArray<readonly [across: number, down: number]> = [
  [1, -1],
  [-1, -1],
  [1, 1],
  [-1, 1],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
