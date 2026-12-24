/**
 * @description
 * How many slots a font has: the cells of a sheet, 13 rows of 16, and the proportional widths of a table
 */
export const SLOT_COUNT = 208;

/**
 * @description
 * The slot right after the last cell of a sheet, where a table keeps its replacement space value
 */
export const REPLACEMENT_SPACE_SLOT = 208;

/**
 * @description
 * The slot after that one, where a table keeps its unproportional width
 */
export const UNPROPORTIONAL_SLOT = 209;

/**
 * @description
 * How many bytes the game keeps a table in: the 208 widths, the replacement space value, the unproportional width.
 * The two tables lie one right after the other.
 */
export const FONT_RECORD_SIZE = 210;
