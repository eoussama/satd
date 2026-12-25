/**
 * @description
 * The accented characters of the game's set, in the order of their bytes.
 * They are not where any Windows or ISO character set has them: the first, the A with a grave accent, is byte 128.
 * The game has no other accented letter, and no letter outside the Latin alphabet.
 * They are the game's own table of characters, read the other way. That table has three more signs, which the stock
 * sheets do not draw from the bytes it gives them, and which are left out here: the inverted exclamation mark at
 * byte 176, the acute accent at byte 177 and the masculine ordinal at byte 95.
 * Byte 177 draws a grave accent in font 1, nothing in font 0 and the digit 1 in fonts 2 and 3,
 * and byte 95 is the underscore, which the game draws as a blank. Neither sign has a byte.
 */
export const ACCENTED_CHARACTERS = "ÀÁÂÄÆÇÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜßàáâäæçèéêëìíîïòóôöùúûüÑñ¿";

/**
 * @description
 * The byte of the first accented character
 */
export const FIRST_ACCENTED_BYTE = 128;

/**
 * @description
 * The inverted exclamation mark, which has no byte of its own.
 * The game's sheets hold it where the caret would be, so the byte of the caret draws it.
 */
export const INVERTED_EXCLAMATION = "¡";

/**
 * @description
 * The byte of the caret, which draws an inverted exclamation mark in all four fonts.
 * The game's own table of characters sends the inverted exclamation mark to byte 176 instead.
 * On the stock sheets that byte is the first cell of the lower rows, which holds the digit 0 of fonts 2 and 3:
 * it draws that digit in every font, so the sheets decide and the byte is the caret's.
 */
export const INVERTED_EXCLAMATION_BYTE = 94;

/**
 * @description
 * What is added to a byte that stands for no character, to get the character that stands for it in a text.
 * The bytes from 176 up are such bytes: a font draws a glyph of the lower rows of its sheet for some of them
 * and nothing for others, and none of them is a character of its own.
 * Each is written as a character of the private use area, from U+E0B0 to U+E0FF,
 * so that a text read from a script can hold it and give it back unchanged.
 */
export const BYTE_STAND_IN_BASE = 0xE000;
