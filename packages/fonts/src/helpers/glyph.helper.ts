import type { TNullable } from "@eoussama/core";

import type { IFontSource, IGlyph, IRemapRange } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { EFont } from "@satd/model";

import {
  BLANK_SLOT,
  FIRST_GLYPH_BYTE,
  LAST_MAIN_FONT_GLYPH_ID,
  MAIN_FONT_REMAP,
  PRICEDOWN_REMAP,
  REPLACEMENT_SPACE_SLOT,
  SLOT_COUNT,
  SUBFONT_REMAP,
  TILDE_BYTE,
  UNDERSCORE_SLOT,
} from "../consts/index.ts";



/**
 * @description
 * Look a glyph id up in a remap
 *
 * @param remap - The remap to look in
 * @param id - The glyph id to look up
 * @returns The slot the remap sends the id to, or null if it leaves the id alone
 */
function findSlot(remap: ReadonlyArray<IRemapRange>, id: number): TNullable<number> {
  const range = remap.find(({ first, last }) => id >= first && id <= last);

  return isDefined(range) ? range.slot + id - range.first : null;
}

/**
 * @description
 * Find the slot a font reads a glyph id at.
 * Fonts 0 and 1 take every id past their last one for the blank.
 * Font 3 looks in its own remap before the one it shares with font 2.
 *
 * @param source - Where the font takes its glyphs from
 * @param id - The glyph id, from 0 to 255
 * @returns The slot, from 0 to 255
 */
function toSlot(source: IFontSource, id: number): number {
  if (!source.remapped) {
    return id > LAST_MAIN_FONT_GLYPH_ID ? BLANK_SLOT : findSlot(MAIN_FONT_REMAP, id) ?? id;
  }

  const own = source.font === EFont.PRICEDOWN ? findSlot(PRICEDOWN_REMAP, id) : null;

  return own ?? findSlot(SUBFONT_REMAP, id) ?? id;
}

/**
 * @description
 * Turn a byte of text into its glyph id, the way the game does: the byte less 32, kept in 8 bits.
 * So a space is id 0, and the bytes below 32 are the ids from 224 to 255.
 *
 * @param byte - The byte, from 0 to 255
 * @returns The glyph id, from 0 to 255
 */
export function toGlyphId(byte: number): number {
  return (byte - FIRST_GLYPH_BYTE) & 0xFF;
}

/**
 * @description
 * Find what a font makes of one byte of text.
 * A space, an underscore and, in fonts 0 and 1, every byte past the last one they draw are blanks:
 * nothing is drawn, and the pen moves by the width of slot 0.
 * For the exclamation mark of font 3 the game reads the width of slot 208 and draws cell 0.
 * In fonts 2 and 3 a byte below 32 or above 239 has a slot past the sheet, which the game draws from all the same.
 * Tokens are not looked at here: a tilde is given the glyph it would have if the game ever drew one.
 *
 * @param source - Where the font takes its glyphs from
 * @param byte - The byte, from 0 to 255
 * @returns The slot the width is read at, and the cell that is drawn
 */
export function getGlyph(source: IFontSource, byte: number): IGlyph {
  const slot = toSlot(source, toGlyphId(byte));

  if (slot === BLANK_SLOT || slot === UNDERSCORE_SLOT) {
    return { slot: BLANK_SLOT, cell: null };
  }

  if (slot === REPLACEMENT_SPACE_SLOT && source.font === EFont.PRICEDOWN) {
    return { slot, cell: BLANK_SLOT };
  }

  return { slot, cell: slot };
}

/**
 * @description
 * Check if a font draws a byte of text from a cell of its sheet.
 * It does not for a blank, for a tilde, which is never drawn, and for a byte whose slot is past the sheet.
 * Whether the cell holds the character the byte stands for is up to the sheet:
 * some cells of the stock sheets are empty, and some hold another character.
 *
 * @param source - Where the font takes its glyphs from
 * @param byte - The byte, from 0 to 255
 * @returns True if the byte is drawn from a cell of the sheet, false otherwise
 */
export function hasGlyph(source: IFontSource, byte: number): boolean {
  const { cell } = getGlyph(source, byte);

  return byte !== TILDE_BYTE && isDefined(cell) && cell < SLOT_COUNT;
}
