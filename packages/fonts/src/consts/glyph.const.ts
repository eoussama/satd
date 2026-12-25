import type { IRemapRange } from "../types/index.ts";



/**
 * @description
 * The byte of glyph id 0, which is the space.
 * The game takes it from every byte of a text to get the byte's glyph id, and keeps the result in 8 bits:
 * a byte below 32 wraps around to an id from 224 to 255.
 */
export const FIRST_GLYPH_BYTE = 32;

/**
 * @description
 * The byte of the tilde, which opens and closes a token.
 * The game never draws it.
 */
export const TILDE_BYTE = 126;

/**
 * @description
 * The slot of the blank, which is the space's.
 * The game draws nothing for it and moves the pen by its width.
 */
export const BLANK_SLOT = 0;

/**
 * @description
 * The slot of the underscore, which the game takes for the blank slot.
 * So an underscore is a blank as wide as a space.
 */
export const UNDERSCORE_SLOT = 63;

/**
 * @description
 * The last glyph id fonts 0 and 1 draw.
 * They take every id above it for the blank slot.
 */
export const LAST_MAIN_FONT_GLYPH_ID = 155;

/**
 * @description
 * The one glyph id that fonts 0 and 1, the first font of each sheet, draw from another slot than its own.
 * They read the sheet directly for every other id up to their last.
 */
export const MAIN_FONT_REMAP: ReadonlyArray<IRemapRange> = [
  { first: 145, last: 145, slot: 64 },
];

/**
 * @description
 * The remap of fonts 2 and 3, the second font of each sheet, whose glyphs lie in the lower rows.
 * It sends the digits, both sets of letters, the accented letters and the inverted question mark down to them,
 * and three signs, the ampersand, the question mark and the caret, to cells of the upper rows
 * that hold the second font's glyph for them.
 * Any other id is drawn from its own slot, which for the punctuation the remap leaves alone
 * is a cell of the upper rows, in the look of the first font.
 */
export const SUBFONT_REMAP: ReadonlyArray<IRemapRange> = [
  { first: 6, last: 6, slot: 10 },
  { first: 16, last: 25, slot: 144 },
  { first: 31, last: 31, slot: 91 },
  { first: 33, last: 58, slot: 155 },
  { first: 62, last: 62, slot: 32 },
  { first: 65, last: 90, slot: 155 },
  { first: 96, last: 118, slot: 181 },
  { first: 119, last: 140, slot: 181 },
  { first: 141, last: 141, slot: 204 },
  { first: 142, last: 142, slot: 204 },
  { first: 143, last: 143, slot: 205 },
];

/**
 * @description
 * What font 3 remaps on its own, before the remap it shares with font 2.
 * Slot 208, where it sends the exclamation mark, is past the sheet: the game draws cell 0 for it,
 * and moves the pen by the replacement space value.
 */
export const PRICEDOWN_REMAP: ReadonlyArray<IRemapRange> = [
  { first: 1, last: 1, slot: 208 },
  { first: 4, last: 4, slot: 93 },
  { first: 7, last: 7, slot: 206 },
  { first: 8, last: 9, slot: 94 },
  { first: 14, last: 14, slot: 207 },
  { first: 26, last: 26, slot: 154 },
];
