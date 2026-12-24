import type { IFontTable } from "../types/index.ts";



/**
 * @description
 * Lay a table out the way the game keeps it in memory, one value to a byte:
 * the 208 widths, then the replacement space value, then the unproportional width.
 * A slot's width is the byte at its number, which is how the game comes to read the last two as widths.
 *
 * @param table - The table to lay out
 * @returns The values of the table, in the order the game keeps them
 */
export function toFontRecord(table: IFontTable): Array<number> {
  return [...table.widths, table.replacementSpace, table.unproportional];
}
