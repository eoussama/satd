import type { TNullable } from "@eoussama/core";

import type { INumberLimits, IStepKeys } from "../types/number.type.ts";

import { tidy } from "@satd/snap";



/**
 * @description
 * The most decimals a number is written with. A float of the game holds about seven digits in all.
 */
const MAX_DECIMALS = 4;

/**
 * @description
 * How many times larger a step is with Shift held
 */
const LARGE_STEP = 10;

/**
 * @description
 * How many times smaller a step is with Alt held
 */
const SMALL_STEP = 0.1;

/**
 * @description
 * Write a number the way a field shows it: with as many decimals as it has, four at most, and no zeros after them
 *
 * @param value - The number to write
 * @returns The number as text, such as "320", "0.48" or "-12.5"
 */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }

  // Minus zero is written as zero.
  return String(Number(value.toFixed(MAX_DECIMALS)) + 0);
}

/**
 * @description
 * Read a number from what is typed in a field: digits with an optional sign and an optional decimal point,
 * which a comma stands for too. Spaces around it are ignored.
 *
 * @param text - The text to read
 * @returns The number, or null when the text is not one
 */
export function parseNumber(text: string): TNullable<number> {
  const trimmed = text.trim().replace(",", ".");

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);

  return Number.isFinite(value) ? value : null;
}

/**
 * @description
 * Bring a number within the limits of what holds it: to a whole number where only whole numbers are kept,
 * and no lower and no higher than it can go
 *
 * @param value - The number to bring in
 * @param limits - What the number is kept within
 * @returns The nearest number within the limits
 */
export function clampNumber(value: number, limits: INumberLimits): number {
  const { min = -Infinity, max = Infinity, integer = false } = limits;
  const whole = integer ? Math.round(value) : value;

  return Math.min(max, Math.max(min, whole));
}

/**
 * @description
 * Tell how much a step is scaled by the keys held with it: ten times with Shift, for a large step,
 * and a tenth with Alt, for a fine one. A number that only holds whole values takes no step finer than one.
 *
 * @param keys - The keys held with the step
 * @param limits - What the number is kept within
 * @returns What the step is multiplied by
 */
export function getStepScale(keys: IStepKeys, limits: INumberLimits = {}): number {
  if (keys.shiftKey) {
    return LARGE_STEP;
  }

  return keys.altKey && limits.integer !== true ? SMALL_STEP : 1;
}

/**
 * @description
 * Add to a number, as a step of an arrow key, of the wheel or of a scrub does. The sum comes out tidy,
 * so that three steps of 0.1 make 0.3, and within the limits of what holds the number.
 *
 * @param value - The number to step from
 * @param delta - How much to add, which is below zero to take away
 * @param limits - What the number is kept within
 * @returns The stepped number
 */
export function stepNumber(value: number, delta: number, limits: INumberLimits = {}): number {
  return clampNumber(tidy(value + delta, value, delta), limits);
}
