import type { IGlyphQuad } from "../types/index.ts";

import {
  CELL_HEIGHT,
  CELL_INSET_BOTTOM,
  CELL_INSET_RIGHT,
  CELL_INSET_TOP,
  CELL_WIDTH,
  FIRST_SHORT_CELL,
  SHEET_COLUMNS,
  SHEET_ROWS,
  SHEET_SIZE,
  SHORT_CELL_HEIGHT,
  SHORT_CELL_INSET_BOTTOM_LEFT,
  SHORT_CELL_INSET_BOTTOM_RIGHT,
} from "../consts/index.ts";



/**
 * @description
 * The width of a cell as a fraction of the sheet's width, a sixteenth
 */
const CELL_U = CELL_WIDTH / SHEET_SIZE;

/**
 * @description
 * The height of a whole cell as a fraction of the sheet's height.
 * The game counts with it for the cells of the short row too.
 */
const CELL_V = CELL_HEIGHT / SHEET_SIZE;

/**
 * @description
 * Add two numbers the way the game does, in 32-bit floats: both are rounded to 32 bits, and so is their sum
 *
 * @param a - The first number
 * @param b - The second number
 * @returns The sum, as a 32-bit float
 */
function add(a: number, b: number): number {
  return Math.fround(Math.fround(a) + Math.fround(b));
}

/**
 * @description
 * Tell how high a cell is, in texels of a stock sheet.
 * The glyph's rectangle on the screen follows it: the game draws a glyph of the short last row,
 * and of any number past it, in a rectangle that is lower by as much.
 *
 * @param cell - The cell a glyph draws, from 0 to 255
 * @returns 40 for a cell below 192, 32 from there on
 */
export function getCellHeight(cell: number): number {
  return cell < FIRST_SHORT_CELL ? CELL_HEIGHT : SHORT_CELL_HEIGHT;
}

/**
 * @description
 * Find the part of a sheet the game samples for a glyph, as fractions of the sheet:
 * from 0 at its left and top edges to 1 at its right and bottom ones.
 * It is a little less than the cell, since the game leaves a margin out at three of its edges.
 * The numbers are worked out in 32-bit floats and in the game's order, so they are the game's to the last digit.
 * A number from 208 on is no cell of the sheet: what the game samples for it lies below the sheet.
 * It is the cell a glyph draws that is asked for, which is not the slot its width is read at
 * for the exclamation mark of font 3.
 *
 * @param cell - The cell the glyph draws, from 0 to 255
 * @returns The sampled part of the sheet, as fractions of its width and its height
 */
export function getGlyphQuad(cell: number): IGlyphQuad {
  const isShort = cell >= FIRST_SHORT_CELL;
  const left = (cell % SHEET_COLUMNS) / SHEET_COLUMNS;
  const start = Math.fround(Math.floor(cell / SHEET_COLUMNS) / SHEET_ROWS);
  const end = add(start, CELL_V);

  return {
    left,
    right: add(add(left, CELL_U), -CELL_INSET_RIGHT),
    top: add(start, CELL_INSET_TOP),
    bottomLeft: add(end, isShort ? -SHORT_CELL_INSET_BOTTOM_LEFT : -CELL_INSET_BOTTOM),
    bottomRight: add(end, isShort ? -SHORT_CELL_INSET_BOTTOM_RIGHT : -CELL_INSET_BOTTOM),
  };
}

/**
 * @description
 * Turn a part of a sheet given in fractions into texels of a sheet of a given size.
 * The texels are not rounded: the game samples between them.
 *
 * @param quad - The part of the sheet, as fractions of its width and its height
 * @param width - The width of the sheet in texels, which is 512 for a stock one
 * @param height - The height of the sheet in texels, which is 512 for a stock one
 * @returns The same part of the sheet, in texels from its left and top edges
 */
export function toTexels(quad: IGlyphQuad, width: number = SHEET_SIZE, height: number = SHEET_SIZE): IGlyphQuad {
  return {
    left: quad.left * width,
    right: quad.right * width,
    top: quad.top * height,
    bottomLeft: quad.bottomLeft * height,
    bottomRight: quad.bottomRight * height,
  };
}
