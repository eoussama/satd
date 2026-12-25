import type { TNullable } from "@eoussama/core";

import type { IFontData, IFontSource, IFontTable, IGlyph, IRemapRange } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { EFont } from "@satd/model";

import {
  BLANK_SLOT,
  FIRST_GLYPH_BYTE,
  FONT_RECORD_SIZE,
  LAST_MAIN_FONT_GLYPH_ID,
  MAIN_FONT_REMAP,
  PRICEDOWN_REMAP,
  REPLACEMENT_SPACE_SLOT,
  SLOT_COUNT,
  SUBFONT_REMAP,
  TILDE_BYTE,
  UNDERSCORE_SLOT,
  UNPROPORTIONAL_SLOT,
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
 * Read the byte the game keeps at a place of a table's record
 *
 * @param table - The table to read
 * @param place - The place in its record, from 0 to 209
 * @returns The value kept there, or null if the table has no width for that slot
 */
function readRecord(table: IFontTable, place: number): TNullable<number> {
  if (place === REPLACEMENT_SPACE_SLOT) {
    return table.replacementSpace;
  }

  if (place === UNPROPORTIONAL_SLOT) {
    return table.unproportional;
  }

  return table.widths[place] ?? null;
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
 * A space, an underscore and, in fonts 0 and 1, every byte below 32 or above 187 are blanks:
 * nothing is drawn, and the pen moves by the width of slot 0.
 * For the exclamation mark of font 3 the game reads the width of slot 208 and draws cell 0.
 * In fonts 2 and 3 a byte below 32 or above 239 has a slot past the sheet, which the game draws from all the same,
 * but for byte 240 in font 3, whose slot is the one the exclamation mark is sent to.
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
 * It does not for a blank, for a tilde, which is never drawn, and for a byte whose cell is past the sheet.
 * The exclamation mark of font 3 is drawn from one: its slot is past the sheet, and its cell is cell 0.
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

/**
 * @description
 * Read the width of a glyph. The pen moves by it, plus the outline, times the scale of the letters,
 * and neither of those two is looked at here.
 * With proportional off it is the table's one unproportional width, whatever the glyph.
 * With it on it is the byte the game keeps at the glyph's slot, and the game does not check the slot:
 * slot 208 reads the replacement space value, slot 209 the unproportional width,
 * and a slot from 210 on reads into what lies after the table.
 * Only fonts 2 and 3 have such slots. After the first table lies the second, so font 2 reads the widths
 * of the second table from its start. After the second lies memory that holds no font data,
 * and what font 3 reads there cannot be told from the tables.
 *
 * @param data - The font data to read
 * @param source - Where the font takes its glyphs from
 * @param glyph - The glyph, as the font makes it of a byte
 * @param proportional - Whether each glyph takes its own width
 * @returns The width, or null where the game reads past both tables or the data has no width
 */
export function getGlyphWidth(data: IFontData, source: IFontSource, glyph: IGlyph, proportional: boolean): TNullable<number> {
  if (!proportional) {
    return data.tables[source.table].unproportional;
  }

  const place = source.table * FONT_RECORD_SIZE + glyph.slot;
  const table: TNullable<IFontTable> = data.tables[Math.floor(place / FONT_RECORD_SIZE)] ?? null;

  return isDefined(table) ? readRecord(table, place % FONT_RECORD_SIZE) : null;
}
