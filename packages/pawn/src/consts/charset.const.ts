/**
 * @description
 * The accented letters of the game's fonts, in the order of the bytes they are drawn from.
 * The first is byte 128 and the last byte 175. No Windows or ISO character set has them there:
 * the game has a table of its own, and this is that table read the other way.
 */
export const ACCENTS = "ÀÁÂÄÆÇÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜßàáâäæçèéêëìíîïòóôöùúûüÑñ¿";

/**
 * @description
 * The byte the first of the accented letters is drawn from
 */
export const FIRST_ACCENT_BYTE = 128;

/**
 * @description
 * The inverted exclamation mark, which the game draws from a byte below the accented letters
 */
export const INVERTED_EXCLAMATION = "¡";

/**
 * @description
 * The byte the game draws an inverted exclamation mark from: 94, where ASCII has the caret.
 * The game's fonts have no caret, and hold the inverted exclamation mark in its place.
 */
export const INVERTED_EXCLAMATION_BYTE = 94;

/**
 * @description
 * The byte written in the place of a character the game has no byte for, a question mark
 */
export const REPLACEMENT_BYTE = 63;
