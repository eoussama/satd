import type { TFontSheet } from "../enums/index.ts";

import { EFontSheet } from "../enums/index.ts";



/**
 * @description
 * The two sheets of the stock fonts.txd, in the order the file holds them
 */
export const STOCK_FONT_SHEETS: ReadonlyArray<TFontSheet> = [EFontSheet.FONT2, EFontSheet.FONT1];

/**
 * @description
 * How long each side of a sheet of the stock fonts.txd is, in pixels.
 * The game takes a sheet of any size, since it finds a glyph by a fraction of the sheet.
 */
export const STOCK_FONT_SHEET_SIZE = 512;
