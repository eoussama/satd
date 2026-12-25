import type { TNullable } from "@eoussama/core";

import type { IFontData, IFontTable } from "../../src/types/font-data.type.ts";

import { describe, expect, it } from "vitest";

import { FontDataError } from "../../src/errors/font-data.error.ts";
import { parseFontData } from "../../src/helpers/fonts-dat.helper.ts";



/**
 * @description
 * The two tables the test file holds. Their numbers are made up, and are nothing like the game's.
 */
const TABLES: readonly [IFontTable, IFontTable] = [
  { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 31 + 1), unproportional: 30, replacementSpace: 11 },
  { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 29 + 2), unproportional: 25, replacementSpace: 12 },
];

/**
 * @description
 * The font data the test file reads as
 */
const DATA: IFontData = { tables: TABLES };

/**
 * @description
 * Turn text into the bytes of a file, one byte to a character
 *
 * @param text - The text, in characters up to 255
 * @returns The bytes of the text
 */
function toBytes(text: string): Uint8Array {
  return Uint8Array.from(text, character => character.charCodeAt(0));
}

/**
 * @description
 * Write the 26 lines of widths of a table, 8 to a line
 *
 * @param table - The table to write
 * @returns The lines, each with its 8 widths
 */
function writeRows(table: IFontTable): Array<string> {
  return Array.from({ length: 26 }, (_, row) => table.widths.slice(row * 8, row * 8 + 8).join("  "));
}

/**
 * @description
 * Write the block of a table: its number and its three sections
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
    ...writeRows(table),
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
 * The lines of the test file, which has the shape of the game's own
 */
const LINES: ReadonlyArray<string> = [
  "# a fonts.dat written for the tests",
  "",
  "[TOTAL_FONTS]",
  "2",
  "",
  ...writeTable(0, TABLES[0]),
  ...writeTable(1, TABLES[1]),
];

/**
 * @description
 * The number a line of the test file has in it, counted from 1
 *
 * @param line - The line to find
 * @param from - The number of the line to start looking at
 * @returns The number of the first such line
 */
function lineOf(line: string, from: number = 1): number {
  return LINES.indexOf(line, from - 1) + 1;
}

/**
 * @description
 * Write the test file with some of its lines replaced
 *
 * @param changes - The new lines, each under the number of the line it replaces
 * @returns The bytes of the changed file
 */
function writeWith(changes: Record<number, string> = {}): Uint8Array {
  return toBytes(LINES.map((line, index) => changes[index + 1] ?? line).join("\n"));
}

/**
 * @description
 * Read a file that has to be refused, and list what is wrong with it
 *
 * @param bytes - The bytes of the file
 * @returns The problems of the file, each as its line and its message
 */
function problemsOf(bytes: Uint8Array): Array<[TNullable<number>, string]> {
  const [error, parsed] = parseFontData(bytes);

  expect(parsed).toBeNull();
  expect(error).toBeInstanceOf(FontDataError);

  return (error?.problems ?? []).map(({ line, message }) => [line, message]);
}

describe("parseFontData", () => {
  describe("a file the game reads whole", () => {
    it("should read both tables, with nothing odd to tell", () => {
      expect(parseFontData(writeWith())).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should read lines that end in a carriage return and a line feed, the last one ending in neither", () => {
      expect(parseFontData(toBytes(LINES.join("\r\n")))).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should read a file whose last line ends in a line feed", () => {
      expect(parseFontData(toBytes(`${LINES.join("\n")}\n`))).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should ignore whatever follows the numbers of a line", () => {
      const row = lineOf(writeRows(TABLES[0])[3]!);
      const bytes = writeWith({
        [row]: `${LINES[row - 1]}    #\tthe fourth row: 1 2 3`,
        [lineOf("30")]: "30 is the width of every glyph",
        [lineOf("11")]: "11#a comment with no space before it",
      });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should read no more numbers than a line is asked for, and ignore the numbers that follow them", () => {
      const row = lineOf(writeRows(TABLES[0])[3]!);
      const bytes = writeWith({
        [lineOf("2")]: "2 5",
        [row]: `${LINES[row - 1]}  99  98  97`,
        [lineOf("30")]: "30 31 32",
        [lineOf("11")]: "11,12",
      });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should take commas, tabs and bytes from 128 up for spaces", () => {
      const row = lineOf(writeRows(TABLES[1])[0]!);
      const bytes = writeWith({
        [row]: `\t ${TABLES[1].widths.slice(0, 8).join(",\t")}\u00E9\u00FF a comment with bytes above 127: \u00C0\u0080`,
        [lineOf("25")]: "\u00A0\u00FF25",
      });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should take the last byte below 32 and the first above 127 for spaces", () => {
      const line = lineOf("25");

      expect(parseFontData(writeWith({ [line]: "\u001F25" }))).toEqual([null, { data: DATA, warnings: [] }]);
      expect(parseFontData(writeWith({ [line]: "\u008025" }))).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should read numbers written with a sign or with zeros in front", () => {
      const bytes = writeWith({ [lineOf("30")]: "+030", [lineOf("11")]: "0011" });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should read a zero written with a minus sign as a plain zero", () => {
      const [, parsed] = parseFontData(writeWith({ [lineOf("30")]: "-0" }));

      expect(parsed?.data.tables[0].unproportional).toBe(0);
      expect(Object.is(parsed?.data.tables[0].unproportional, 0)).toBe(true);
    });

    it("should take every number from 0 to 255", () => {
      const [, parsed] = parseFontData(writeWith({ [lineOf("30")]: "0", [lineOf("11")]: "255" }));

      expect(parsed?.data.tables[0].unproportional).toBe(0);
      expect(parsed?.data.tables[0].replacementSpace).toBe(255);
    });

    it("should ignore what follows a section name on its line", () => {
      const bytes = writeWith({ [lineOf("[PROP]")]: "[PROP] the widths of the first table", [lineOf("[UNPROP]")]: "   [UNPROP]\t# indented" });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should skip the lines between sections that are not section names", () => {
      const bytes = writeWith({
        [lineOf("", lineOf("[FONT_ID]"))]: "1 2 3 4 5 6 7 8",
        [lineOf("", lineOf("[UNPROP]"))]: "[SOMETHING_ELSE]",
        [lineOf("", lineOf("[REPLACEMENT_SPACE_CHAR]"))]: "#[UNPROP]",
      });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should fill the first table with the sections that come before any table number", () => {
      const lines = LINES.filter((_, index) => index + 1 !== lineOf("[FONT_ID]") && index + 1 !== lineOf("0"));

      expect(parseFontData(toBytes(lines.join("\n")))).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should keep the last of two sections that fill the same thing", () => {
      const bytes = toBytes([...LINES, "[FONT_ID]", "0", "[UNPROP]", "99"].join("\n"));
      const [error, parsed] = parseFontData(bytes);

      expect(error).toBeNull();
      expect(parsed?.data.tables[0]).toEqual({ ...TABLES[0], unproportional: 99 });
      expect(parsed?.data.tables[1]).toEqual(TABLES[1]);
    });

    it("should read the tables in whatever order the file has them", () => {
      const lines = [...writeTable(1, TABLES[1]), ...writeTable(0, TABLES[0])];

      expect(parseFontData(toBytes(lines.join("\n")))).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should stop a line at a zero byte, as the game does", () => {
      const bytes = writeWith({ [lineOf("30")]: "30\u00007 8 9", [lineOf("")]: "\u0000[FONT_ID]" });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should read a line longer than 511 bytes in pieces, each as a line", () => {
      const comment = `#${"x".repeat(510)}`;
      const lines = [...LINES, `${comment}[FONT_ID]`, "0", `${comment}[UNPROP] and the rest of the long line`, "77"];
      const [error, parsed] = parseFontData(toBytes(lines.join("\n")));

      expect(error).toBeNull();
      expect(parsed?.data.tables[0].unproportional).toBe(77);
      expect(parsed?.data.tables[1]).toEqual(TABLES[1]);
    });

    it("should leave the bytes it is given as they were", () => {
      const bytes = writeWith();
      const copy = Uint8Array.from(bytes);

      parseFontData(bytes);

      expect(bytes).toEqual(copy);
    });
  });

  describe("the number of fonts", () => {
    it("should warn when it is not 2, and read the file all the same", () => {
      const line = lineOf("2");

      expect(parseFontData(writeWith({ [line]: "3" }))).toEqual([null, {
        data: DATA,
        warnings: [{ line, message: "expected 2 after [TOTAL_FONTS], found 3" }],
      }]);
    });

    it("should warn when its line holds no number", () => {
      const line = lineOf("2");

      expect(parseFontData(writeWith({ [line]: "# two" }))).toEqual([null, {
        data: DATA,
        warnings: [{ line, message: "expected 2 after [TOTAL_FONTS], found no number" }],
      }]);
    });

    it("should not be missed when the file does not give it", () => {
      const bytes = writeWith({ [lineOf("[TOTAL_FONTS]")]: "", [lineOf("2")]: "" });

      expect(parseFontData(bytes)).toEqual([null, { data: DATA, warnings: [] }]);
    });

    it("should take the line after its name whatever that line holds, a section name included", () => {
      const bytes = writeWith({ [lineOf("2")]: "[FONT_ID]", [lineOf("2") + 1]: "1" });
      const [error, parsed] = parseFontData(bytes);

      expect(error).toBeNull();
      expect(parsed?.data).toEqual(DATA);
      expect(parsed?.warnings).toEqual([{ line: lineOf("2"), message: "expected 2 after [TOTAL_FONTS], found no number" }]);
    });

    it("should refuse a file that ends at its name", () => {
      const bytes = toBytes([...LINES, "[TOTAL_FONTS]"].join("\n"));

      expect(problemsOf(bytes)).toEqual([[LINES.length + 1, "expected 1 line of numbers after [TOTAL_FONTS], found 0"]]);
    });
  });

  describe("a file the game would misread", () => {
    it("should refuse a line of widths that holds fewer than 8 numbers", () => {
      const row = lineOf(writeRows(TABLES[0])[5]!);
      const bytes = writeWith({ [row]: "1 2 3 4 5" });

      expect(problemsOf(bytes)).toEqual([[row, "expected 8 whole numbers after [PROP], found 5"]]);
    });

    it("should stop reading a line of widths at what is not a number", () => {
      const row = lineOf(writeRows(TABLES[0])[5]!);

      expect(problemsOf(writeWith({ [row]: "1 2 3x 4 5 6 7 8" }))).toEqual([[row, "expected 8 whole numbers after [PROP], found 3"]]);
      expect(problemsOf(writeWith({ [row]: "1 2 3.5 4 5 6 7 8" }))).toEqual([[row, "expected 8 whole numbers after [PROP], found 3"]]);
      expect(problemsOf(writeWith({ [row]: "1 2 + 4 5 6 7 8" }))).toEqual([[row, "expected 8 whole numbers after [PROP], found 2"]]);
    });

    it("should not take byte 127 for a space, since the game does not", () => {
      const line = lineOf("25");

      expect(problemsOf(writeWith({ [line]: "\u007F25" }))).toEqual([[line, "expected 1 whole number after [UNPROP], found 0"]]);
    });

    it("should take the lines after a section name as they come, and refuse a comment or an empty line among them", () => {
      const first = lineOf(writeRows(TABLES[1])[0]!);
      const value = lineOf("25");

      expect(problemsOf(writeWith({ [first]: "# the widths" }))).toEqual([[first, "expected 8 whole numbers after [PROP], found 0"]]);
      expect(problemsOf(writeWith({ [first + 9]: "" }))).toEqual([[first + 9, "expected 8 whole numbers after [PROP], found 0"]]);
      expect(problemsOf(writeWith({ [value]: "" }))).toEqual([[value, "expected 1 whole number after [UNPROP], found 0"]]);
    });

    it("should refuse a number that does not fit in a byte", () => {
      const row = lineOf(writeRows(TABLES[0])[0]!);
      const bytes = writeWith({ [row]: "1 256 3 -4 5 6 7 99999999999999999999", [lineOf("12")]: "300" });

      expect(problemsOf(bytes)).toEqual([
        [row, "expected a whole number from 0 to 255 after [PROP], found 256"],
        [row, "expected a whole number from 0 to 255 after [PROP], found -4"],
        [row, "expected a whole number from 0 to 255 after [PROP], found 100000000000000000000"],
        [lineOf("12"), "expected a whole number from 0 to 255 after [REPLACEMENT_SPACE_CHAR], found 300"],
      ]);
    });

    it("should refuse a table number that is neither 0 nor 1", () => {
      const line = lineOf("1", lineOf("[FONT_ID]", lineOf("11")));

      expect(problemsOf(writeWith({ [line]: "2" }))).toEqual([
        [line, "expected a whole number from 0 to 1 after [FONT_ID], found 2"],
        [null, "expected a [PROP] section for table 1"],
        [null, "expected a [UNPROP] section for table 1"],
        [null, "expected a [REPLACEMENT_SPACE_CHAR] section for table 1"],
      ]);
    });

    it("should refuse a table number that is not a number, and fill no table with what follows it", () => {
      const line = lineOf("0");

      expect(problemsOf(writeWith({ [line]: "zero" }))).toEqual([
        [line, "expected 1 whole number after [FONT_ID], found 0"],
        [null, "expected a [PROP] section for table 0"],
        [null, "expected a [UNPROP] section for table 0"],
        [null, "expected a [REPLACEMENT_SPACE_CHAR] section for table 0"],
      ]);
    });

    it("should match a section name exactly, and miss the section of a name written another way", () => {
      const line = lineOf("[UNPROP]");

      for (const name of ["[unprop]", "[UNPROP]:", "UNPROP", "[ UNPROP ]"]) {
        expect(problemsOf(writeWith({ [line]: name }))).toEqual([[null, "expected a [UNPROP] section for table 0"]]);
      }
    });

    it("should tell every section a file does not have", () => {
      const lines = LINES.slice(0, lineOf("[UNPROP]", lineOf("25") - 1) - 1);

      expect(problemsOf(toBytes(lines.join("\n")))).toEqual([
        [null, "expected a [UNPROP] section for table 1"],
        [null, "expected a [REPLACEMENT_SPACE_CHAR] section for table 1"],
      ]);
    });

    it("should refuse a file that ends among the lines of a section", () => {
      const title = lineOf("[PROP]", lineOf("11"));
      const lines = LINES.slice(0, title + 3);

      expect(problemsOf(toBytes(lines.join("\n")))).toEqual([
        [title, "expected 26 lines of numbers after [PROP], found 3"],
        [null, "expected a [UNPROP] section for table 1"],
        [null, "expected a [REPLACEMENT_SPACE_CHAR] section for table 1"],
      ]);
    });

    it("should refuse a file that ends at a section name", () => {
      const title = lineOf("[REPLACEMENT_SPACE_CHAR]", lineOf("25"));
      const lines = LINES.slice(0, title);

      expect(problemsOf(toBytes(lines.join("\n")))).toEqual([[title, "expected 1 line of numbers after [REPLACEMENT_SPACE_CHAR], found 0"]]);
    });

    it("should count the lines of the file, not the pieces a long line is read in", () => {
      const lines = [`#${"x".repeat(1200)}`, ...LINES];
      const row = lineOf(writeRows(TABLES[0])[5]!);
      const bytes = toBytes(lines.map((line, index) => (index === row ? "1 2 3" : line)).join("\n"));

      expect(problemsOf(bytes)).toEqual([[row + 1, "expected 8 whole numbers after [PROP], found 3"]]);
    });

    it("should list everything wrong, in the order it is found", () => {
      const row = lineOf(writeRows(TABLES[0])[2]!);
      const bytes = writeWith({ [row]: "1 2 300", [lineOf("30")]: "x", [lineOf("12")]: "-1" });

      expect(problemsOf(bytes)).toEqual([
        [row, "expected 8 whole numbers after [PROP], found 3"],
        [row, "expected a whole number from 0 to 255 after [PROP], found 300"],
        [lineOf("30"), "expected 1 whole number after [UNPROP], found 0"],
        [lineOf("12"), "expected a whole number from 0 to 255 after [REPLACEMENT_SPACE_CHAR], found -1"],
      ]);
    });
  });

  describe("a file that is not a fonts.dat", () => {
    it("should refuse an empty file, telling the six sections it lacks", () => {
      expect(problemsOf(new Uint8Array())).toEqual([
        [null, "expected a [PROP] section for table 0"],
        [null, "expected a [UNPROP] section for table 0"],
        [null, "expected a [REPLACEMENT_SPACE_CHAR] section for table 0"],
        [null, "expected a [PROP] section for table 1"],
        [null, "expected a [UNPROP] section for table 1"],
        [null, "expected a [REPLACEMENT_SPACE_CHAR] section for table 1"],
      ]);
    });

    it("should refuse text that holds no section", () => {
      expect(problemsOf(toBytes("Lorem ipsum dolor sit amet,\nconsectetur adipiscing elit."))).toHaveLength(6);
    });

    it("should never throw, whatever bytes it is given", () => {
      const noise = Uint8Array.from({ length: 4096 }, (_, index) => (index * 7919 + (index >> 3) * 104729) % 256);
      const zeros = new Uint8Array(2048);
      const names = toBytes("[PROP]\n[UNPROP]\n[FONT_ID]\n[REPLACEMENT_SPACE_CHAR]\n[TOTAL_FONTS]\n[FONT_ID]");

      for (const bytes of [noise, zeros, names]) {
        const [error, parsed] = parseFontData(bytes);

        expect(error).toBeInstanceOf(FontDataError);
        expect(parsed).toBeNull();
      }
    });
  });
});
