import type { TNullable } from "@eoussama/core";

import { formatFloat32, toFloat32 } from "@satd/model";



/**
 * @description
 * How many significant digits always tell one number from every other
 */
const NUMBER_DIGITS = 17;

/**
 * @description
 * Write a number the way a printed sheet does: the shortest decimal that reads back as the same number,
 * in full, with no exponent, since a sheet has none. Zero is written without a sign, as a sheet holds it.
 * A number that is not finite is written as NaN, Infinity or -Infinity, which do not read back.
 * See "The canonical form" in docs/dsl.md.
 *
 * @param value - The number to write
 * @returns The number as digits, with a point between them when it has a fraction
 */
export function formatSheetNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }

  if (value === 0) {
    return "0";
  }

  const sign = value < 0 ? "-" : "";
  const [mantissa = "", power] = String(Math.abs(value)).split("e");

  if (power === undefined) {
    return `${sign}${mantissa}`;
  }

  // JavaScript writes an exponent from 1e21 up and below 1e-6: digits to fill with zeros on one side or the other.
  const [whole = "", fraction = ""] = mantissa.split(".");
  const digits = `${whole}${fraction}`;
  const exponent = Number(power) - fraction.length;

  return exponent > 0 ? `${sign}${digits}${"0".repeat(exponent)}` : `${sign}0.${digits.padStart(-exponent, "0")}`;
}

/**
 * @description
 * Find the number to write for a place in a group: the shortest decimal that, added to the offset of the group,
 * lands on the float32 the place is held as. The sum is taken in double precision and brought to a float32 once,
 * as a sheet reads it, so under an offset of 200.5 the float32 nearest to 210.3 is written 9.8,
 * not the 9.800003 that taking one from the other gives.
 * See "It places them" in docs/dsl.md.
 *
 * @param offset - What a sheet adds to the number: the sum of the origins of the groups around it
 * @param target - The float32 the place has to be
 * @returns The number as a sheet writes it, or null if no number added to the offset gives the place
 */
export function toLocalNumber(offset: number, target: number): TNullable<string> {
  if (offset === 0) {
    return formatFloat32(target);
  }

  const difference = target - offset;

  for (let precision = 1; precision <= NUMBER_DIGITS; precision++) {
    const local = Number(difference.toPrecision(precision));

    if (toFloat32(offset + local) === target) {
      return formatSheetNumber(local);
    }
  }

  return null;
}
