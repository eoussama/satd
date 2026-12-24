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
 * The byte written in the place of a character the game has no byte for, a question mark
 */
export const REPLACEMENT_BYTE = 63;
