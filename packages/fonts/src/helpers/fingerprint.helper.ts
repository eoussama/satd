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
 * It tells a table that was modified, by hand or by a tool, from the one it was made from.
 * It is no proof against a table built on purpose to have the fingerprint of another.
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
 * Check if font data has a given pair of fingerprints, one for each of its tables.
 * Both the sum and the hash of both tables have to be the ones given.
 *
 * @param data - The font data to check
 * @param fingerprints - The fingerprints its two tables should have, each under the number of its table
 * @returns True if both tables have their fingerprint, false otherwise
 */
export function hasFontFingerprints(data: IFontData, fingerprints: readonly [IFontFingerprint, IFontFingerprint]): boolean {
  return Object.values(EFontTable).every((table) => {
    const { sum, hash } = getFontFingerprint(data.tables[table]);

    return sum === fingerprints[table].sum && hash === fingerprints[table].hash;
  });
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
  return hasFontFingerprints(data, STOCK_FONT_FINGERPRINTS);
}
