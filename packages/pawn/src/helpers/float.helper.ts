import type { TNullable } from "@eoussama/core";

import type { TFloatStyle } from "../enums/index.ts";

import { CLASSIC_DECIMALS, FLOAT32_DIGITS, MAX_FIXED_DECIMALS } from "../consts/index.ts";
import { EFloatStyle } from "../enums/index.ts";



/**
 * @description
 * What the compiler takes for a float: digits, a point, digits, and an exponent it may leave out
 */
const FLOAT_LITERAL = /^(\d[\d_]*\.\d[\d_]*)(?:e(-?\d+))?$/;

/**
 * @description
 * The largest number up to which every whole number is a float32, and none that is not whole lies between two of them
 */
const MAX_WHOLE_FLOAT32 = 2 ** 24;

/**
 * @description
 * Read digits around a point the way the compiler does: one after another, in 64-bit arithmetic, the ones after the
 * point as a whole number of their own that is scaled down at the end. Underscores between digits are passed over.
 *
 * @param text - The digits around their point
 * @returns The number, before it is brought to a float32
 */
function readDecimal(text: string): number {
  const point = text.indexOf(".");
  let whole = 0;
  let fraction = 0;
  let scale = 1;

  for (let index = 0; index < text.length; index++) {
    const digit = text.charCodeAt(index) - 48;

    if (digit >= 0 && digit <= 9 && index < point) {
      whole = whole * 10 + digit;
    }
    else if (digit >= 0 && digit <= 9) {
      fraction = fraction * 10 + digit;
      scale = scale / 10;
    }
  }

  return whole + fraction * scale;
}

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
  const [, digits, exponent] = FLOAT_LITERAL.exec(text) ?? [];

  if (digits === undefined) {
    return null;
  }

  return Math.fround(exponent === undefined ? readDecimal(digits) : readDecimal(digits) * Number(`1e${exponent}`));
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
 * Find a decimal with a number of significant digits that the compiler reads back as a positive float32.
 * Two of them lie next to the float32, one on either side. The nearer one is tried first, and the other one too, since
 * next to a power of two a float32 has more room on one side than on the other: 2 to the power of 87 is read back
 * from 8 digits that lie above it, and not from the 8 nearest to it.
 *
 * @param value - The float32 to write, above zero
 * @param precision - How many significant digits to write
 * @returns The decimal, or null if the compiler reads neither of the two back as the float32
 */
function findDecimal(value: number, precision: number): TNullable<string> {
  const nearest = toPrecise(value, precision);

  if (Math.fround(readDecimal(nearest)) === value) {
    return nearest;
  }

  const step = Number(`1e${Number(value.toExponential(precision - 1).split("e")[1]) - (precision - 1)}`);
  const other = toPrecise(Number(nearest) > value ? Number(nearest) - step : Number(nearest) + step, precision);

  return Math.fround(readDecimal(other)) === value ? other : null;
}

/**
 * @description
 * Write a positive float32 as the shortest decimal the compiler reads back as the same float32.
 * A decimal can only be read back as a float32 that is as near to it as half the distance to the next one.
 * So a number of digits is passed over when the decimal of that many digits next to the float32 is further away than
 * twice the whole distance, which plain arithmetic tells and leaves room for what the arithmetic itself rounds.
 *
 * @param value - The float32 to write, above zero
 * @returns The shortest decimal that is the number to the compiler
 */
function toShortest(value: number): string {
  if (value <= MAX_WHOLE_FLOAT32 && Number.isInteger(value)) {
    return `${value}.0`;
  }

  const room = Math.max(value * 2 ** -22, 2 ** -148);
  let scale = 10 ** -Math.floor(Math.log10(value));

  for (let precision = 1; precision < FLOAT32_DIGITS; precision++) {
    const isNear = Math.abs(Math.round(value * scale) / scale - value) <= room;
    const found = isNear ? findDecimal(value, precision) : null;

    if (found !== null) {
      return found;
    }

    scale *= 10;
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
