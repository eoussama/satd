import { tidy } from "@satd/snap";



/**
 * @description
 * The most decimals a number is kept with, which are the ones a field shows. A float of the game holds about seven digits in all.
 */
const MAX_DECIMALS = 4;

/**
 * @description
 * How near the middle of two whole numbers a number is that the noise of floats can have taken to the wrong side of it, as 1.005 times 100 is
 */
const HALFWAY = 1e-6;

/**
 * @description
 * How large a number can be for its noise to be far below that
 */
const PLAIN_LIMIT = 1e8;

/**
 * @description
 * Round a number that was worked out to the nearest whole one, as if there were no noise in it. The noise only counts in the middle of two whole numbers,
 * and is cleared away only there: it takes far longer than the rounding does, and a drag of thousands of TextDraws rounds many thousands with each picture.
 *
 * @param value - The number
 * @returns The nearest whole number, the greater one from right in the middle
 */
function roundPlain(value: number): number {
  const isPlain = Math.abs(value) < PLAIN_LIMIT && Math.abs(value - Math.floor(value) - 0.5) > HALFWAY;

  return Math.round(isPlain ? value : tidy(value));
}

/**
 * @description
 * Write a number with the fewest decimals that keep it as near as asked to what it is, so that a script reads well
 * where nothing on a screen would tell the difference: 101.33333 is 101.33 when a hundredth more or less does not show
 *
 * @param value - The number
 * @param tolerance - How far from the number what comes back may be
 * @returns The number with the fewest decimals that is near enough, with four of them at most
 */
export function toNeat(value: number, tolerance: number): number {
  for (let decimals = 0; decimals < MAX_DECIMALS; decimals++) {
    const scale = 10 ** decimals;
    // A whole number over a power of ten is the float nearest to those decimals: there is no noise in it.
    const neat = roundPlain(value * scale) / scale;

    if (Math.abs(neat - value) <= tolerance) {
      return neat + 0;
    }
  }

  return Number(value.toFixed(MAX_DECIMALS)) + 0;
}

/**
 * @description
 * Take a number that was worked out for one that was not meant to change: the one it was,
 * when the two are nearer than anything on a screen tells
 *
 * @param value - The number that was worked out
 * @param previous - The number it was
 * @param tolerance - How far apart the two may be and still be the same
 * @returns The number it was, or the neat form of the one that was worked out when it differs
 */
export function holdNeat(value: number, previous: number, tolerance: number): number {
  return Math.abs(value - previous) <= tolerance ? previous : toNeat(value, tolerance);
}
