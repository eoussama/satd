import type { ISize } from "@satd/viewport";

import { inOrder } from "@satd/language";
import { SCREEN_MAX, SCREEN_MIN, SCREEN_SHAPE_TOLERANCE, SCREEN_SHAPES } from "../consts/screen.const.ts";



/**
 * @description
 * The largest term a shape is written with as a fraction, as in 21:9. Beyond it a fraction says little, as 50:27 does,
 * and the shape is written as a decimal to 1.
 */
const SHAPE_MAX_TERM = 21;

/**
 * @description
 * Bring a length of a screen to a whole number of pixels within its limits
 *
 * @param length - The length asked for, in pixels
 * @param min - The least it can be
 * @param max - The most it can be
 * @returns The nearest length a screen can have, which is the least when the one asked for is not a number
 */
function clampLength(length: number, min: number, max: number): number {
  return Number.isNaN(length) ? min : Math.min(max, Math.max(min, Math.round(length)));
}

/**
 * @description
 * Bring a size to one a screen can have: whole pixels, from SCREEN_MIN to SCREEN_MAX on each axis
 *
 * @param size - The size asked for, in pixels
 * @returns The nearest size a screen can have
 */
export function clampScreen(size: ISize): ISize {
  return {
    width: clampLength(size.width, SCREEN_MIN.width, SCREEN_MAX.width),
    height: clampLength(size.height, SCREEN_MIN.height, SCREEN_MAX.height),
  };
}

/**
 * @description
 * Check if two sizes are the same size
 *
 * @param first - A size
 * @param second - Another size
 * @returns True if they are as wide and as tall as each other, false otherwise
 */
export function isSameSize(first: ISize, second: ISize): boolean {
  return first.width === second.width && first.height === second.height;
}

/**
 * @description
 * Write the size of a screen the way people read one, as in "1920 × 1080"
 *
 * @param size - The size of the screen, in pixels
 * @returns Its width and its height around a multiplication sign
 */
export function formatScreen(size: ISize): string {
  return inOrder(`${size.width} × ${size.height}`);
}

/**
 * @description
 * Find the greatest whole number that divides two whole numbers
 *
 * @param first - A whole number
 * @param second - Another whole number
 * @returns Their greatest common divisor
 */
function getDivisor(first: number, second: number): number {
  return second === 0 ? first : getDivisor(second, first % second);
}

/**
 * @description
 * Tell the shape of a screen the way people call it, as in "16:9".
 * A screen within a hundredth of a shape that has a name is called by it, so 1366 by 768 is 16:9 and 2560 by 1080 is 21:9.
 * Any other is its width to its height in the smallest whole numbers, as in "7:3",
 * or its width to a height of 1 when those numbers are too large to say anything, as in "1.85:1".
 *
 * @param size - The size of the screen, in pixels
 * @returns The shape of the screen
 */
export function getScreenShape(size: ISize): string {
  const ratio = size.width / size.height;
  const named = SCREEN_SHAPES.find(([, shape]) => Math.abs(ratio / shape - 1) <= SCREEN_SHAPE_TOLERANCE);

  if (named !== undefined) {
    return named[0];
  }

  const divisor = getDivisor(size.width, size.height);
  const terms = [size.width / divisor, size.height / divisor];

  return terms.every(term => Number.isInteger(term) && term <= SHAPE_MAX_TERM) ? terms.join(":") : `${ratio.toFixed(2)}:1`;
}

/**
 * @description
 * Write what is said of a screen over its corner on the canvas, as in "1920 × 1080 · 16:9"
 *
 * @param size - The size of the screen, in pixels
 * @returns Its size and its shape
 */
export function labelScreen(size: ISize): string {
  return `${formatScreen(size)} · ${getScreenShape(size)}`;
}

/**
 * @description
 * Check if a stage has been measured and has room to show anything
 *
 * @param stage - The stage
 * @returns True if it is wider and taller than nothing, false otherwise
 */
export function hasSize(stage: ISize): boolean {
  return stage.width > 0 && stage.height > 0;
}
