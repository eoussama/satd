/**
 * @description
 * The accented characters of the game's set, in the order of their bytes.
 * They are not where any Windows or ISO character set has them: the first, the A with a grave accent, is byte 128.
 * The game has no other accented letter, and no letter outside the Latin alphabet.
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
 * The byte of the caret, which draws an inverted exclamation mark
 */
export const INVERTED_EXCLAMATION_BYTE = 94;

/**
 * @description
 * What is added to a byte that stands for no character, to get the character that stands for it in a text.
 * The bytes from 176 up are such bytes: fonts 2 and 3 read them directly in the lower rows of their sheet,
 * and no character of any set means that. Each is written as a character of the private use area, U+E0B0 to U+E0FF,
 * so that a text read from a script can hold it and give it back unchanged.
 */
export const BYTE_STAND_IN_BASE = 0xE000;
