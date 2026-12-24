import type { IFontData, IFontTable } from "../types/index.ts";

import { SLOT_COUNT } from "./font-data.const.ts";



/**
 * @description
 * The one width the stand-in font data gives everything: half the width of a cell.
 * It is a round number chosen for this project. It is not a measure of the game's tables, and is not taken from them.
 */
export const APPROXIMATE_WIDTH = 16;

/**
 * @description
 * The table the stand-in font data has twice
 */
const APPROXIMATE_TABLE: IFontTable = {
  widths: Array.from<number>({ length: SLOT_COUNT }).fill(APPROXIMATE_WIDTH),
  unproportional: APPROXIMATE_WIDTH,
  replacementSpace: APPROXIMATE_WIDTH,
};

/**
 * @description
 * Font data that stands in for the user's own until they give their data/fonts.dat.
 * Every glyph of every font has the same width, blanks included, with proportional on or off.
 * It lets a text be laid out before any file is there, and that is all it is good for:
 * the widths are not the game's, so the game gives the same text another width and breaks its lines elsewhere.
 * Whatever is shown with it has to be called approximate.
 */
export const APPROXIMATE_FONT_DATA: IFontData = {
  tables: [APPROXIMATE_TABLE, APPROXIMATE_TABLE],
};
