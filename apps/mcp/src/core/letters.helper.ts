import type { IFontData, TFontSheet } from "@satd/fonts";
import type { ISheet } from "@satd/raster";

import { Buffer } from "node:buffer";
import { inflateSync } from "node:zlib";
import letters from "../data/letters.json" with { type: "json" };



/**
 * @description
 * Make the table of widths the game has for two of its fonts of one that stands in for it
 *
 * @param widths - The width of each glyph
 * @returns The table
 */
function toTable(widths: ReadonlyArray<number>): IFontData["tables"][0] {
  return { widths, unproportional: 20, replacementSpace: widths[0] ?? 8 };
}

/**
 * @description
 * How wide the letters are that stand in for those of the game: as in an open font, and on the whole as wide as the game's
 */
export const LETTER_DATA: IFontData = { tables: [toTable(letters.tables[0] ?? []), toTable(letters.tables[1] ?? [])] };

/**
 * @description
 * The sheets of those letters, which are unpacked as the first screen is painted
 */
let sheets: ReadonlyMap<TFontSheet, ISheet> = new Map();

/**
 * @description
 * Get the letters that stand in for those of the game
 *
 * @returns Their sheets
 */
export function getLetterSheets(): ReadonlyMap<TFontSheet, ISheet> {
  if (sheets.size === 0) {
    sheets = new Map(Object.entries(letters.sheets).map(([sheet, packed]) => [sheet as TFontSheet, { width: letters.size, height: letters.size, alpha: new Uint8Array(inflateSync(Buffer.from(packed, "base64"))), pixels: null }]));
  }

  return sheets;
}
