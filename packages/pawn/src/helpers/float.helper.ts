import type { TNullable } from "@eoussama/core";

import type { TFloatStyle } from "../enums/index.ts";

import { isDefined } from "@eoussama/core";

import { CLASSIC_DECIMALS, FLOAT32_DIGITS, MAX_FIXED_DECIMALS } from "../consts/index.ts";
import { EFloatStyle } from "../enums/index.ts";



/**
 * @description
 * Read a float the way the compiler does, which is stricter than most: digits, a point, at least one digit
 * after it, and optionally a lowercase e and an exponent that can only have a minus sign. Underscores may
 * stand between digits. A sign in front is not part of the number.
 * The steps are the compiler's own, in the same order and in the same 64-bit arithmetic, so the float32 is the
 * one the compiled script holds even where another reader would round the other way.
 * An exponent is raised the way the compiler built for Windows raises it.
 *
 * @param text - The text to read
 * @returns The float32 the compiler makes of the text, or null if the text is not a float to the compiler
 */
export function parseFloatLiteral(text: string): TNullable<number> {
  const match = /^(\d[\d_]*)\.(\d[\d_]*)(?:e(-?\d+))?$/.exec(text);

  if (match === null) {
    return null;
  }

  const [, whole = "", fraction = "", exponent = "0"] = match;
  let number = 0;
  let decimals = 0;
  let scale = 1;

  for (const digit of whole.replaceAll("_", "")) {
    number = number * 10 + Number(digit);
  }

  for (const digit of fraction.replaceAll("_", "")) {
    decimals = decimals * 10 + Number(digit);
    scale = scale / 10;
  }

  return Math.fround((number + decimals * scale) * Number(`1e${exponent}`));
}

/**
 * @description
 * Write the digits and the exponent of a number out in full, with no exponent left
 *
 * @param digits - The digits of the number, the first of which stands before the point
 * @param exponent - The power of ten the digits are raised to
 * @returns The same number as digits around a point, with at least one digit on either side
 */
function toPlainDecimal(digits: string, exponent: number): string {
  if (exponent < 0) {
    return `0.${"0".repeat(-exponent - 1)}${digits}`;
  }

  const whole = digits.slice(0, exponent + 1).padEnd(exponent + 1, "0");
  const fraction = digits.slice(exponent + 1);

  return `${whole}.${fraction === "" ? "0" : fraction}`;
}

/**
 * @description
 * Write a positive float32 with a number of significant digits, rounded, and no exponent
 *
 * @param value - The float32 to write, above zero
 * @param precision - How many significant digits to write
 * @returns The number as digits around a point
 */
function toPrecise(value: number, precision: number): string {
  const [mantissa = "", exponent = ""] = value.toExponential(precision - 1).split("e");

  return toPlainDecimal(mantissa.replace(".", "").replace(/0+$/, ""), Number(exponent));
}

/**
 * @description
 * Write a positive float32 as the shortest decimal the compiler reads back as the same float32.
 * With each number of digits, two decimals lie next to the float32, one on either side. The nearer one is tried
 * first, and the other one too, since next to a power of two a float32 has more room on one side than on the other:
 * 2 to the power of 87 is read back from 8 digits that lie above it, and not from the 8 nearest to it.
 *
 * @param value - The float32 to write, above zero
 * @returns The shortest decimal that is the number to the compiler
 */
function toShortest(value: number): string {
  for (let precision = 1; precision < FLOAT32_DIGITS; precision++) {
    const nearest = toPrecise(value, precision);
    const step = Number(`1e${Number(value.toExponential(precision - 1).split("e")[1]) - (precision - 1)}`);
    const other = toPrecise(Number(nearest) > value ? Number(nearest) - step : Number(nearest) + step, precision);
    const found = [nearest, other].find(text => parseFloatLiteral(text) === value);

    if (isDefined(found)) {
      return found;
    }
  }

  return toPrecise(value, FLOAT32_DIGITS);
}

/**
 * @description
 * Write a float32 that is not negative with all the decimals of its exact value, or with the 60 that toFixed
 * stops at. From 1e21 up a float32 is a whole number, which toFixed would write with an exponent.
 *
 * @param value - The float32 to write, zero or above
 * @param decimals - How many decimals to write, 60 at most
 * @returns The number with that many decimals, rounded at the last one
 */
function toDecimals(value: number, decimals: number): string {
  return value >= 1e21 ? `${BigInt(value)}.${"0".repeat(decimals)}` : value.toFixed(decimals);
}

/**
 * @description
 * Write a float32 that is not negative the way the server's %f does: every digit of its exact value up to the
 * sixth decimal, and nothing after it. The number is cut, not rounded.
 *
 * @param value - The float32 to write, zero or above
 * @returns The number with six decimals
 */
function toClassic(value: number): string {
  const exact = toDecimals(value, MAX_FIXED_DECIMALS);

  return exact.slice(0, exact.indexOf(".") + 1 + CLASSIC_DECIMALS);
}

/**
 * @description
 * Bring a number of decimals into what the fixed style can write: a whole number from 1 to 60.
 * A float needs one digit after its point to be a float to the compiler.
 *
 * @param decimals - The number of decimals asked for
 * @returns The number of decimals to write
 */
function toDecimalCount(decimals: number): number {
  return decimals >= 1 ? Math.min(Math.trunc(decimals), MAX_FIXED_DECIMALS) : 1;
}

/**
 * @description
 * Write a number as a float the compiler accepts: digits, a point, at least one digit after it, and no
 * exponent. The number is first brought to the float32 a Pawn cell holds, so 0.48 is the float32 nearest to
 * 0.48, and each style writes that float32.
 * A negative number has its minus sign in front, which Pawn reads as an operator on the number after it.
 * Zero is written without a sign, and so is a number that is not finite, which no float can write: it comes
 * out as zero, and is for the caller to report.
 * The classic style is exact for every float32 below 1e16. Above it the server's own digits run out.
 *
 * @param value - The number to write
 * @param style - How to write it
 * @param decimals - How many decimals the fixed style writes, from 1 to 60
 * @returns The number as Pawn code
 */
export function formatFloat(value: number, style: TFloatStyle = EFloatStyle.SHORTEST, decimals: number = 3): string {
  const float = Math.fround(value);

  if (!Number.isFinite(float) || float === 0) {
    return style === EFloatStyle.SHORTEST ? "0.0" : toDecimals(0, style === EFloatStyle.CLASSIC ? CLASSIC_DECIMALS : toDecimalCount(decimals));
  }

  const size = Math.abs(float);
  const sign = float < 0 ? "-" : "";

  switch (style) {
    case EFloatStyle.CLASSIC:
      return `${sign}${toClassic(size)}`;

    case EFloatStyle.FIXED:
      return `${sign}${toDecimals(size, toDecimalCount(decimals))}`;

    default:
      return `${sign}${toShortest(size)}`;
  }
}
