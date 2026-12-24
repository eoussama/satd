/**
 * @description
 * How many cells a row of a sheet holds
 */
export const SHEET_COLUMNS = 16;

/**
 * @description
 * How many rows of cells the height of a sheet holds: twelve whole rows and eight tenths of a thirteenth.
 * The game divides the number of a row by it to find where the row starts.
 */
export const SHEET_ROWS = 12.8;

/**
 * @description
 * The side of a stock sheet, in texels.
 * A modified sheet can be larger, and the game draws from it all the same: it places a cell as a fraction of the sheet.
 */
export const SHEET_SIZE = 512;

/**
 * @description
 * The width of a cell, in texels of a stock sheet
 */
export const CELL_WIDTH = 32;

/**
 * @description
 * The height of a cell, in texels of a stock sheet
 */
export const CELL_HEIGHT = 40;

/**
 * @description
 * The height of a cell of the last row, which is cut short where the sheet ends
 */
export const SHORT_CELL_HEIGHT = 32;

/**
 * @description
 * The first cell of the short last row.
 * From it on, the game draws a glyph in a rectangle as high as a short cell.
 */
export const FIRST_SHORT_CELL = 192;

/**
 * @description
 * How much of a cell the game leaves out at its right edge, as a fraction of the sheet's width.
 * The game samples a little less than the whole cell, so that the glyphs next to it do not bleed in.
 */
export const CELL_INSET_RIGHT = 0.001;

/**
 * @description
 * How much of a cell the game leaves out at its top, as a fraction of the sheet's height
 */
export const CELL_INSET_TOP = 0.0021;

/**
 * @description
 * How much of a whole cell the game leaves out at its bottom, as a fraction of the sheet's height
 */
export const CELL_INSET_BOTTOM = 0.0021;

/**
 * @description
 * How far above where a whole cell would end the game samples the bottom left corner of a short glyph,
 * as a fraction of the sheet's height
 */
export const SHORT_CELL_INSET_BOTTOM_LEFT = 0.016;

/**
 * @description
 * The same for the bottom right corner of a short glyph, which the game samples a little lower than the left one
 */
export const SHORT_CELL_INSET_BOTTOM_RIGHT = 0.015;
