/**
 * @description
 * How opaque Windows makes a pixel that a letter covers so many sixteenths of, from none to all of it, of 255.
 * It is more than what is covered, which is what makes letters of the game look heavier than those of a browser.
 */
export const COVERAGE_ALPHAS: ReadonlyArray<number> = [0, 77, 104, 124, 140, 154, 167, 178, 189, 199, 208, 217, 225, 233, 240, 248, 255];

/**
 * @description
 * How far each black copy of a text is from it that makes its outline, across and down, by how thick the outline is
 */
export const OUTLINE_COPIES: Readonly<Record<number, ReadonlyArray<readonly [across: number, down: number]>>> = {
  1: [[0, -1], [0, 1], [-1, 0], [1, 0]],
  2: [[0, -2], [-1, -1], [1, -1], [0, 2], [-1, 1], [1, 1], [-2, 0], [2, 0]],
};
