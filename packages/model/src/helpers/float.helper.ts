import type { TResult } from "@eoussama/core";

import { isDefined } from "@eoussama/core";



/**
 * @description
 * How many significant digits always tell one float32 from every other
 */
const FLOAT32_DIGITS = 9;

/**
 * @description
 * A decimal number as whole digits times a power of ten, such as 48 and -2 for 0.48
 */
type TDecimal = readonly [digits: number, exponent: number];

/**
 * @description
 * Bring a number to the 32-bit float the game holds for it, which is the float32 nearest to it.
 * It is what a TextDraw holds for a position, a letter size, a text size, a rotation and a zoom.
 * A number too large for a float32 becomes one that is not finite, and one too small becomes zero.
 * Zero comes out without a sign: neither a saved document nor Pawn code nor the screen tells the two zeros apart.
 *
 * @param value - The number
 * @returns The float32 nearest to the number
 */
export function toFloat32(value: number): number {
  // Adding zero turns the zero that has a sign into the one that has none.
  return Math.fround(value) + 0;
}

/**
 * @description
 * Read a decimal number as the float32 nearest to it
 *
 * @param digits - The digits of the number, as a whole number
 * @param exponent - The power of ten the digits are times
 * @returns The float32
 */
function readDecimal(digits: number, exponent: number): number {
  return Math.fround(Number(`${digits}e${exponent}`));
}

/**
 * @description
 * Find the decimal number of the fewest digits that reads back as a float32.
 * With each number of digits, two decimals lie next to the float32, one on either side. The nearer one is tried
 * first, and the other one too, since next to a power of two a float32 has more room on one side than on the other.
 *
 * @param size - The float32, above zero
 * @returns The digits of the shortest decimal, and the power of ten they are times
 */
function findShortest(size: number): TDecimal {
  for (let precision = 1; precision < FLOAT32_DIGITS; precision++) {
    const [mantissa = "", power = ""] = size.toExponential(precision - 1).split("e");
    const digits = Number(mantissa.replace(".", ""));
    const exponent = Number(power) - (precision - 1);
    const other = Number(`${digits}e${exponent}`) > size ? digits - 1 : digits + 1;
    const found = [digits, other].find(candidate => readDecimal(candidate, exponent) === size);

    if (isDefined(found)) {
      return [found, exponent];
    }
  }

  const [mantissa = "", power = ""] = size.toExponential(FLOAT32_DIGITS - 1).split("e");

  return [Number(mantissa.replace(".", "")), Number(power) - (FLOAT32_DIGITS - 1)];
}

/**
 * @description
 * Write a decimal number out in full, with no exponent and no digit that says nothing:
 * no zero in front of its whole part, and none at the end of its fraction
 *
 * @param digits - The digits of the number, as a whole number above zero
 * @param exponent - The power of ten the digits are times
 * @returns The number as digits, with a point between them when it has a fraction
 */
function toPlainDecimal(digits: number, exponent: number): string {
  const written = String(digits);
  const kept = written.replace(/0+$/, "");
  const decimals = -(exponent + written.length - kept.length);

  if (decimals <= 0) {
    return `${kept}${"0".repeat(-decimals)}`;
  }

  return kept.length > decimals
    ? `${kept.slice(0, -decimals)}.${kept.slice(-decimals)}`
    : `0.${kept.padStart(decimals, "0")}`;
}

/**
 * @description
 * Write a number as the shortest decimal that reads back as the same float32.
 * The game holds a position, a letter size, a text size, a rotation and a zoom in 32-bit floats, and so does
 * a TextDraw. A float32 is seldom the decimal that was typed for it: the one nearest to 0.48 is
 * 0.47999998927116394. Written this way it is 0.48 again, which is what a field of the editor shows.
 * The number is first brought to the float32 nearest to it, so 0.48 itself is written the same.
 * The digits are written out in full, without an exponent. Zero is written without a sign, as a TextDraw holds it.
 * A number that is not finite is written as NaN, Infinity or -Infinity, which do not read back.
 *
 * @param value - The number to write
 * @returns The shortest decimal that parseFloat32 reads back as the float32 nearest to the number
 */
export function formatFloat32(value: number): string {
  const float = toFloat32(value);

  if (!Number.isFinite(float)) {
    return String(float);
  }

  if (float === 0) {
    return "0";
  }

  return `${float < 0 ? "-" : ""}${toPlainDecimal(...findShortest(Math.abs(float)))}`;
}

/**
 * @description
 * Read a float32 from text: digits, with or without a point among them, a sign in front and an exponent behind.
 * Spaces around it are ignored. The number is brought to the float32 nearest to it, which is what the game would hold,
 * so what formatFloat32 wrote reads back as the float32 it was written from. Zero is read without a sign.
 *
 * @param text - The text to read
 * @returns The float32, or an error if the text is not a number or is one too large for a float32
 */
export function parseFloat32(text: string): TResult<Error, number> {
  const trimmed = text.trim();
  const value = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed) ? toFloat32(Number(trimmed)) : Number.NaN;

  return Number.isFinite(value) ? [null, value] : [new Error(`"${text}" is not a number a 32-bit float can hold`), null];
}
