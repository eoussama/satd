import type { TDirection } from "../enums/index.ts";
import type { IPoint } from "../types/index.ts";

import { EDirection } from "../enums/index.ts";



/**
 * @description
 * Where each direction leads on each axis: -1 toward the left or the top, 1 toward the right or the bottom, 0 nowhere
 */
const DIRECTIONS: Record<TDirection, IPoint> = {
  [EDirection.LEFT]: { x: -1, y: 0 },
  [EDirection.RIGHT]: { x: 1, y: 0 },
  [EDirection.UP]: { x: 0, y: -1 },
  [EDirection.DOWN]: { x: 0, y: 1 },
};

/**
 * @description
 * Read the power of ten a number is written with: 2 for 123.4, and -1 for 0.5
 *
 * @param value - The number to read
 * @returns The power of ten of its first digit
 */
function getMagnitude(value: number): number {
  return Number(value.toExponential().split("e")[1]);
}

/**
 * @description
 * Drop the noise floats leave in a number, such as the 0.30000000000000004 that 0.1 and 0.2 add up to.
 * The number is kept to fifteen significant digits, twice what a float of the game holds.
 * A sum holds no more digits than the largest of its terms does, so a sum given with its terms is kept to those:
 * what is left of 100.3 less 100 comes out as 0.3, though floats hold fewer than fifteen digits of it right.
 *
 * @param value - The number to tidy
 * @param terms - The numbers the value was added up from, when it is a sum
 * @returns The number without the noise
 */
export function tidy(value: number, ...terms: ReadonlyArray<number>): number {
  const largest = Math.max(Math.abs(value), ...terms.map(Math.abs));
  const lost = getMagnitude(largest) - getMagnitude(value);
  const digits = lost > 0 ? 15 - lost : 15;
  const tidied = digits > 0 ? Number(value.toPrecision(digits)) : 0;

  // A number about as large as floats get would round up to one that is not finite.
  return Number.isFinite(tidied) ? tidied : value;
}

/**
 * @description
 * Round a number to the nearest multiple of a step, such as 0.5.
 * A number halfway between two multiples goes to the greater one.
 * A step that is not a positive finite number rounds nothing.
 * A number too large for floats to count the steps it holds is left as it is.
 *
 * @param value - The number to round
 * @param step - The step whose multiples the number is rounded to
 * @returns The nearest multiple of the step, or the number as it is when the step rounds nothing
 */
export function roundToStep(value: number, step: number): number {
  if (!Number.isFinite(step) || step <= 0) {
    return value;
  }

  // The division leaves noise of its own, which would take 0.15 for less than halfway between 0.1 and 0.2.
  const rounded = tidy(Math.round(tidy(value / step)) * step);

  return Number.isFinite(rounded) ? rounded : value;
}

/**
 * @description
 * Round a position to the nearest multiple of a step on both axes
 *
 * @param point - The position to round
 * @param step - The step whose multiples the position is rounded to
 * @returns The rounded position
 */
export function roundPointToStep(point: IPoint, step: number): IPoint {
  return { x: roundToStep(point.x, step), y: roundToStep(point.y, step) };
}

/**
 * @description
 * Nudge a position by a step in one direction.
 * The axis it moves on comes out tidy, so that three nudges of 0.1 make 0.3 and a nudge there and back comes home,
 * and the other axis is left as it is.
 *
 * @param point - The position to nudge
 * @param direction - The way to nudge it
 * @param step - How far to nudge it
 * @returns The nudged position
 */
export function nudge(point: IPoint, direction: TDirection, step: number): IPoint {
  const { x, y } = DIRECTIONS[direction];

  return {
    x: x === 0 ? point.x : tidy(point.x + x * step, point.x, step),
    y: y === 0 ? point.y : tidy(point.y + y * step, point.y, step),
  };
}
