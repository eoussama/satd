import type { TNullable } from "@eoussama/core";
import type { IColorChannels } from "@satd/model";

import type { ILineProblem, IVehicleColorList, IVehicleColors } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { readLines, scanValues } from "./line.helper.ts";



/**
 * @description
 * How many bytes of a line the game reads at once in its file of vehicle colors, one less than its buffer holds
 */
const MAX_COLOR_LINE_LENGTH = 1023;

/**
 * @description
 * The section that holds the table of colors
 */
const TABLE_SECTION = "col";

/**
 * @description
 * The section that holds the lists of the models whose entries have four colors
 */
const QUAD_SECTION = "car4";

/**
 * @description
 * The section that holds the lists of the models whose entries have two colors
 */
const PAIR_SECTION = "car";

/**
 * @description
 * The sections of the file, in the order the game tries their names: the second starts with the third
 */
const SECTIONS: ReadonlyArray<string> = [TABLE_SECTION, QUAD_SECTION, PAIR_SECTION];

/**
 * @description
 * How many entries the list of a model has at the most
 */
const MAX_ENTRIES = 8;

/**
 * @description
 * How many colors an entry has in the game's memory, whatever its line gives
 */
const ENTRY_LENGTH = 4;

/**
 * @description
 * What a line starts with when it closes a section
 */
const SECTION_END = "end";

/**
 * @description
 * What a line starts with when it is a comment
 */
const COMMENT = "#";

/**
 * @description
 * The red, the green and the blue of a color as the game reads them: whole numbers, before it keeps each in a byte
 */
type TColorValues = readonly [red: number, green: number, blue: number];

/**
 * @description
 * Tell where the game starts looking at a line of the file: at its first character above a space.
 * It compares bytes as signed numbers, so a byte above 127 is below a space too.
 *
 * @param text - The line, one character for each byte
 * @returns The place of that character, which is the length of the line when it has none
 */
function findStart(text: string): number {
  const start = Array.from(text, character => character.charCodeAt(0)).findIndex(code => code > 32 && code < 128);

  return start === -1 ? text.length : start;
}

/**
 * @description
 * Keep the numbers among the values that were read from a line
 *
 * @param values - The values, as they were read
 * @returns The numbers, in order
 */
function toNumbers(values: ReadonlyArray<number | string>): Array<number> {
  return values.filter(value => typeof value === "number");
}

/**
 * @description
 * Read the list of colors a line gives a model: the name of the model, then numbers of colors,
 * as many to an entry as the section says. The game reads 8 entries at most, keeps each number in a byte,
 * and does not use the numbers that are left over when the last entry is not whole.
 *
 * @param line - The line, as the game reads values from it
 * @param size - How many colors an entry has in the section of the line
 * @returns The list of the model, and how many numbers the line gives
 */
function readList(line: string, size: number): { readonly list: IVehicleColorList; readonly count: number } {
  const values = scanValues(line, `s${"d".repeat(MAX_ENTRIES * size)}`);
  const numbers = toNumbers(values);
  const entries = Array.from({ length: Math.floor(numbers.length / size) }, (_, index) => {
    const entry = new Uint8Array(ENTRY_LENGTH);

    entry.set(numbers.slice(index * size, index * size + size));

    return entry;
  });

  return { list: { modelName: values.filter(value => typeof value === "string").join(""), entries }, count: numbers.length };
}

/**
 * @description
 * Read the game's file of vehicle colors, the way the game does: line by line, with commas for spaces.
 * An empty line and a comment are skipped. Outside a section, a line that starts with the name of one opens it:
 * col for the table of colors, car for the lists of two colors an entry, car4 for those of four.
 * In a section, a line that starts with end closes it.
 * A line of the table gives the red, the green and the blue of the next color. Like the game, a line that gives
 * fewer than three keeps the others as the line before left them, which is how one slip of the stock file is read.
 * A value is kept in one byte, as the game keeps it.
 *
 * @param bytes - The bytes of the file
 * @returns The table of colors and the list of each model, and what is wrong with lines of the file
 */
export function parseVehicleColors(bytes: Uint8Array): IVehicleColors {
  const colors: Array<IColorChannels> = [];
  const models: Array<IVehicleColorList> = [];
  const problems: Array<ILineProblem> = [];
  let section: TNullable<string> = null;
  let last: TColorValues = [0, 0, 0];

  for (const { number, text } of readLines(bytes, MAX_COLOR_LINE_LENGTH)) {
    const start = findStart(text);
    const body = text.slice(start).replace(/[,\r]/g, " ");
    const line = `${text.slice(0, start)}${body}`;

    if (body === "" || body.startsWith(COMMENT)) {
      continue;
    }

    if (isNil(section)) {
      section = SECTIONS.find(name => body.startsWith(name)) ?? null;
    }
    else if (body.startsWith(SECTION_END)) {
      section = null;
    }
    else if (section === TABLE_SECTION) {
      const read = toNumbers(scanValues(line, "ddd"));
      const [red = last[0], green = last[1], blue = last[2]] = read;

      colors.push({ red: red & 0xFF, green: green & 0xFF, blue: blue & 0xFF, alpha: 255 });
      last = [red, green, blue];

      if (read.length < last.length) {
        problems.push({ line: number, message: `The line gives ${read.length} of the 3 values of a color, and the game keeps the others as the line before left them` });
      }
    }
    else {
      const size = section === QUAD_SECTION ? ENTRY_LENGTH : 2;
      const { list, count } = readList(line, size);

      models.push(list);

      if (count % size !== 0) {
        problems.push({ line: number, message: `The line gives ${count} numbers of colors where an entry has ${size}, and the game does not use the last ${count % size}` });
      }
    }
  }

  return { colors, models, problems };
}
