/**
 * @description
 * How many bytes of a line of fonts.dat the game reads at once.
 * It reads a longer line in pieces, and takes each piece for a line.
 */
export const MAX_LINE_LENGTH = 511;

/**
 * @description
 * How many widths a line of [PROP] holds
 */
export const WIDTHS_PER_LINE = 8;

/**
 * @description
 * How many tables the game has room for, which is also what [TOTAL_FONTS] says in the stock file
 */
export const FONT_TABLE_COUNT = 2;

/**
 * @description
 * The largest value a table can hold, since the game keeps each one in an unsigned byte
 */
export const MAX_WIDTH = 255;
