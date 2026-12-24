import type { IFontData, IFontFingerprint, IFontTable } from "../types/index.ts";

import { STOCK_FONT_FINGERPRINTS } from "../consts/index.ts";
import { EFontTable } from "../enums/index.ts";
import { toFontRecord } from "./font-data.helper.ts";



/**
 * @description
 * The number an FNV-1a hash of 32 bits starts from
 */
const HASH_OFFSET = 0x811C9DC5;

/**
 * @description
 * The number an FNV-1a hash of 32 bits is multiplied by after each value
 */
const HASH_PRIME = 0x01000193;

/**
 * @description
 * Take the fingerprint of a width table: the sum of its widths, and a hash of everything it holds.
 * The hash is FNV-1a in 32 bits, taken over the table as the game keeps it:
 * the 208 widths in order, then the replacement space value, then the unproportional width.
 * Two tables with one fingerprint are the same table for every purpose but an attack, which a width table is no target of.
 *
 * @param table - The table to take the fingerprint of
 * @returns The fingerprint of the table
 */
export function getFontFingerprint(table: IFontTable): IFontFingerprint {
  return {
    sum: table.widths.reduce((sum, width) => sum + width, 0),
    hash: toFontRecord(table).reduce((hash, value) => Math.imul(hash ^ value, HASH_PRIME) >>> 0, HASH_OFFSET),
  };
}

/**
 * @description
 * Check if a table has a given fingerprint
 *
 * @param table - The table to check
 * @param fingerprint - The fingerprint it should have
 * @returns True if the table has that sum and that hash, false otherwise
 */
function hasFingerprint(table: IFontTable, fingerprint: IFontFingerprint): boolean {
  const { sum, hash } = getFontFingerprint(table);

  return sum === fingerprint.sum && hash === fingerprint.hash;
}

/**
 * @description
 * Check if font data is the stock one, that of an unmodified game, by the fingerprints of its two tables.
 * Font data that is not has been modified or was made for another alphabet:
 * text laid out with it is laid out as its owner's game does, and not as other players' games do.
 *
 * @param data - The font data to check
 * @returns True if both tables are the stock ones, false otherwise
 */
export function isStockFontData(data: IFontData): boolean {
  return Object.values(EFontTable).every(table => hasFingerprint(data.tables[table], STOCK_FONT_FINGERPRINTS[table]));
}
