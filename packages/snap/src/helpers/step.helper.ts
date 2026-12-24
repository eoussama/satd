import type { IPoint } from "../types/index.ts";



/**
 * @description
 * Drop the noise floats leave in a number, such as the 0.30000000000000004 that 0.1 and 0.2 add up to.
 * The number is kept to fifteen significant digits, twice what a float of the game holds.
 *
 * @param value - The number to tidy
 * @returns The number without the noise
 */
export function tidy(value: number): number {
  return Number(value.toPrecision(15));
}

/**
 * @description
 * Round a number to the nearest multiple of a step, such as 0.5.
 * A number halfway between two multiples goes to the greater one.
 * A step that is not a positive finite number rounds nothing.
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
  return tidy(Math.round(tidy(value / step)) * step);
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
