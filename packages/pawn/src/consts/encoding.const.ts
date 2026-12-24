/**
 * @description
 * The characters Windows-1252 has at the bytes from 128 to 159, in the order of the bytes.
 * Five of the bytes have no character there, 129, 141, 143, 144 and 157: the control character of the same
 * number stands in for each, as it does in browsers.
 * From 160 up, and below 128, a byte of Windows-1252 is the Unicode character of the same number.
 */
export const CP1252_SPECIALS = "\u20AC\u0081\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u008D\u017D\u008F\u0090\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u009D\u017E\u0178";

/**
 * @description
 * The byte the first of the characters of Windows-1252 that differ from Unicode is at
 */
export const FIRST_CP1252_SPECIAL_BYTE = 128;
