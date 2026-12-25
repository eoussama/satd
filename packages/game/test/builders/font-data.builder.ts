import type { IFontData, IFontTable } from "@satd/fonts";



/**
 * @description
 * The font data the test file reads as. Its numbers are made up, and are nothing like the game's.
 */
export const TEST_FONT_DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 31 + 1), unproportional: 30, replacementSpace: 11 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 29 + 2), unproportional: 25, replacementSpace: 12 },
  ],
};

/**
 * @description
 * Write the block of a table as a fonts.dat has it: its number and its three sections
 *
 * @param id - The number of the table
 * @param table - The table to write
 * @returns The lines of the block
 */
function writeTable(id: number, table: IFontTable): Array<string> {
  return [
    "[FONT_ID]",
    `${id}`,
    "",
    "[PROP]",
    ...Array.from({ length: 26 }, (_, row) => `${table.widths.slice(row * 8, row * 8 + 8).join("  ")}   # row ${row}`),
    "",
    "[UNPROP]",
    `${table.unproportional}`,
    "",
    "[REPLACEMENT_SPACE_CHAR]",
    `${table.replacementSpace}`,
    "",
  ];
}

/**
 * @description
 * Build the bytes of a fonts.dat in the shape of the game's own, from made-up tables
 *
 * @param total - The number the file gives for how many fonts it holds, which is 2 in a file with nothing odd
 * @param tables - The tables the file holds, each written under its place in the list
 * @returns The bytes of the file
 */
export function buildFontData(total: number = 2, tables: ReadonlyArray<IFontTable> = TEST_FONT_DATA.tables): Uint8Array<ArrayBuffer> {
  const lines = ["# a fonts.dat written for the tests", "", "[TOTAL_FONTS]", `${total}`, "", ...tables.flatMap((table, id) => writeTable(id, table))];

  return Uint8Array.from(lines.join("\r\n"), character => character.charCodeAt(0));
}
