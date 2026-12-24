import type { TNonEmptyArray, TNullable, TResult } from "@eoussama/core";

import type { TFontSection, TFontTable } from "../enums/index.ts";
import type { IFontDataProblem, IFontTable, IParsedFontData } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { SLOT_COUNT } from "../consts/index.ts";
import { EFontSection, EFontTable } from "../enums/index.ts";
import { FontDataError } from "../errors/index.ts";



/**
 * @description
 * How many bytes of a line the game reads at once, one less than its buffer holds.
 * It reads a longer line in pieces, and takes each piece for a line.
 */
const MAX_LINE_LENGTH = 511;

/**
 * @description
 * How many widths a line of [PROP] holds
 */
const WIDTHS_PER_LINE = 8;

/**
 * @description
 * How many tables the game has room for, which is also what [TOTAL_FONTS] says in the stock file
 */
const FONT_TABLE_COUNT = 2;

/**
 * @description
 * The largest value a table can hold, since the game keeps each one in an unsigned byte
 */
const MAX_WIDTH = 255;

/**
 * @description
 * The byte that ends a line
 */
const LINE_FEED = 10;

/**
 * @description
 * The byte that ends what the game sees of a line
 */
const END_OF_TEXT = 0;

/**
 * @description
 * The first byte the game keeps as it is. It takes every byte below it for a space.
 */
const SPACE = 32;

/**
 * @description
 * The last byte the game keeps as it is.
 * It compares bytes as signed numbers, so every byte above it is below zero, and a space too.
 */
const LAST_KEPT_BYTE = 127;

/**
 * @description
 * The byte of the comma, which the game takes for a space as well
 */
const COMMA = 44;

/**
 * @description
 * A line of the file as the game sees it
 */
interface ILine {

  /**
   * @description
   * The number the line has in the file, counted from 1
   */
  readonly number: number;

  /**
   * @description
   * What the game makes of the line: nothing but characters from the space to byte 127, with no space in front
   */
  readonly text: string;
}

/**
 * @description
 * What has been read of a table so far. A section that has not come yet is null.
 */
interface IFontTableDraft {

  /**
   * @description
   * What a [PROP] section gave
   */
  widths: TNullable<Array<number>>;

  /**
   * @description
   * What an [UNPROP] section gave
   */
  unproportional: TNullable<number>;

  /**
   * @description
   * What a [REPLACEMENT_SPACE_CHAR] section gave
   */
  replacementSpace: TNullable<number>;
}

/**
 * @description
 * Where the reading of a file stands
 */
interface IReading {

  /**
   * @description
   * The bytes of the file
   */
  readonly bytes: Uint8Array;

  /**
   * @description
   * Where the next line starts
   */
  position: number;

  /**
   * @description
   * The number the next line has in the file
   */
  line: number;

  /**
   * @description
   * What has been read of the two tables
   */
  readonly drafts: readonly [IFontTableDraft, IFontTableDraft];

  /**
   * @description
   * The draft the sections fill.
   * It is the first table's until a [FONT_ID] says otherwise, as in the game,
   * and one that is thrown away after a [FONT_ID] that names no table.
   */
  draft: IFontTableDraft;

  /**
   * @description
   * What keeps the file from being used
   */
  readonly problems: Array<IFontDataProblem>;

  /**
   * @description
   * What is odd about the file and does not keep the game from using it
   */
  readonly warnings: Array<IFontDataProblem>;
}

/**
 * @description
 * Start a table of which nothing has been read
 *
 * @returns The empty draft
 */
function createDraft(): IFontTableDraft {
  return { widths: null, unproportional: null, replacementSpace: null };
}

/**
 * @description
 * Turn the bytes of a line into what the game sees of it.
 * The line stops at its first zero byte. Every byte below 32 or above 127 and every comma becomes a space,
 * and the spaces in front are dropped.
 *
 * @param bytes - The bytes of the line, its line feed included
 * @returns The line as the game sees it
 */
function toText(bytes: Uint8Array): string {
  const end = bytes.indexOf(END_OF_TEXT);
  const seen = end === -1 ? bytes : bytes.subarray(0, end);
  const characters = Array.from(seen, byte => (byte < SPACE || byte > LAST_KEPT_BYTE || byte === COMMA ? SPACE : byte));

  return String.fromCharCode(...characters).trimStart();
}

/**
 * @description
 * Read the next line of the file, the way the game does: up to its line feed, and no more than 511 bytes at once
 *
 * @param reading - Where the reading stands, which moves on by one line
 * @returns The line, or null at the end of the file
 */
function readLine(reading: IReading): TNullable<ILine> {
  if (reading.position >= reading.bytes.length) {
    return null;
  }

  const piece = reading.bytes.subarray(reading.position, reading.position + MAX_LINE_LENGTH);
  const feed = piece.indexOf(LINE_FEED);
  const bytes = feed === -1 ? piece : piece.subarray(0, feed + 1);
  const line: ILine = { number: reading.line, text: toText(bytes) };

  reading.position += bytes.length;
  reading.line += feed === -1 ? 0 : 1;

  return line;
}

/**
 * @description
 * Read the whole numbers a line starts with, the way the game's own reading of a number goes:
 * spaces are skipped, a sign may come first, and the number ends at the first character that is not a digit.
 * The reading stops at whatever is not a number, so a comment after the numbers is left alone.
 *
 * @param text - The line, or what is left of it
 * @param count - How many numbers to read at most
 * @returns The numbers found, which can be fewer than asked for
 */
function readNumbers(text: string, count: number): Array<number> {
  const [found] = /^ *[+-]?\d+/.exec(text) ?? [];

  if (count === 0 || isNil(found)) {
    return [];
  }

  // Adding zero turns a zero written with a minus sign into a plain one.
  return [Number(found) + 0, ...readNumbers(text.slice(found.length), count - 1)];
}

/**
 * @description
 * Read the lines of numbers that follow a section name, and note what is wrong with them.
 * The lines are taken as they come: the game skips neither a comment nor an empty line there.
 * Where the game would carry on with the numbers an earlier line left behind, the file is refused.
 *
 * @param reading - Where the reading stands, which moves past the lines
 * @param title - The line that holds the section name
 * @param section - The section name
 * @param lines - How many lines the section has
 * @param count - How many numbers each of its lines holds
 * @param max - The largest number the section can hold
 * @returns The numbers that were read, which only keep the reading going when there is a problem with them:
 * font data with a problem is never returned
 */
function readValues(reading: IReading, title: ILine, section: TFontSection, lines: number, count: number, max: number): Array<number> {
  const values: Array<number> = [];

  for (let index = 0; index < lines; index++) {
    const line = readLine(reading);

    if (isNil(line)) {
      reading.problems.push({ line: title.number, message: `expected ${lines} ${lines === 1 ? "line" : "lines"} of numbers after ${section}, found ${index}` });

      return values;
    }

    const numbers = readNumbers(line.text, count);

    if (numbers.length < count) {
      reading.problems.push({ line: line.number, message: `expected ${count} whole ${count === 1 ? "number" : "numbers"} after ${section}, found ${numbers.length}` });
    }

    for (const value of numbers.filter(number => number < 0 || number > max)) {
      reading.problems.push({ line: line.number, message: `expected a whole number from 0 to ${max} after ${section}, found ${value}` });
    }

    values.push(...numbers);
  }

  return values;
}

/**
 * @description
 * Read the number of fonts.
 * The game does nothing with it, so a number that is not 2, or no number at all, is only worth a warning.
 * A file that ends there is refused, like one that ends in any other section.
 *
 * @param reading - Where the reading stands, which moves past the line
 * @param title - The line that holds the section name
 */
function readTotal(reading: IReading, title: ILine): void {
  const line = readLine(reading);

  if (isNil(line)) {
    reading.problems.push({ line: title.number, message: `expected 1 line of numbers after ${EFontSection.TOTAL_FONTS}, found 0` });

    return;
  }

  const [total] = readNumbers(line.text, 1);

  if (total !== FONT_TABLE_COUNT) {
    reading.warnings.push({ line: line.number, message: `expected ${FONT_TABLE_COUNT} after ${EFontSection.TOTAL_FONTS}, found ${total ?? "no number"}` });
  }
}

/**
 * @description
 * Read a line that is not a line of numbers, and the lines of numbers that follow it if it holds a section name.
 * The name is the first word of the line, and what follows it on the line is ignored.
 * Any other line is skipped, as the game skips it: a comment, an empty line or anything else.
 * A section whose line holds no number is given a zero, so that it is not also told as a section the file lacks.
 *
 * @param reading - Where the reading stands, which moves past the section
 * @param title - The line to read
 */
function readSection(reading: IReading, title: ILine): void {
  const [name] = title.text.split(" ");

  if (name === EFontSection.TOTAL_FONTS) {
    readTotal(reading, title);
  }
  else if (name === EFontSection.FONT_ID) {
    const [id] = readValues(reading, title, name, 1, 1, EFontTable.SUBTITLES);
    const table: TNullable<TFontTable> = Object.values(EFontTable).find(value => value === id) ?? null;

    reading.draft = isNil(table) ? createDraft() : reading.drafts[table];
  }
  else if (name === EFontSection.PROP) {
    reading.draft.widths = readValues(reading, title, name, SLOT_COUNT / WIDTHS_PER_LINE, WIDTHS_PER_LINE, MAX_WIDTH);
  }
  else if (name === EFontSection.UNPROP) {
    reading.draft.unproportional = readValues(reading, title, name, 1, 1, MAX_WIDTH)[0] ?? 0;
  }
  else if (name === EFontSection.REPLACEMENT_SPACE_CHAR) {
    reading.draft.replacementSpace = readValues(reading, title, name, 1, 1, MAX_WIDTH)[0] ?? 0;
  }
}

/**
 * @description
 * Note that a table lacks a section, and carry on with a stand-in for what the section would have given.
 * The stand-in only keeps the reading going: font data with a problem is never returned.
 *
 * @param reading - Where the reading stands, which the problem is added to
 * @param table - The table that lacks the section
 * @param section - The section name
 * @param fallback - What stands in for the values of the section
 * @returns The stand-in
 */
function reject<T>(reading: IReading, table: TFontTable, section: TFontSection, fallback: T): T {
  reading.problems.push({ line: null, message: `expected a ${section} section for table ${table}` });

  return fallback;
}

/**
 * @description
 * Make a table of what was read of it, which has to be all three of its sections
 *
 * @param reading - Where the reading stands
 * @param table - The table to make
 * @returns The table, or a stand-in for whatever of it the file does not have
 */
function toTable(reading: IReading, table: TFontTable): IFontTable {
  const { widths, unproportional, replacementSpace } = reading.drafts[table];

  return {
    widths: widths ?? reject(reading, table, EFontSection.PROP, []),
    unproportional: unproportional ?? reject(reading, table, EFontSection.UNPROP, 0),
    replacementSpace: replacementSpace ?? reject(reading, table, EFontSection.REPLACEMENT_SPACE_CHAR, 0),
  };
}

/**
 * @description
 * Check if a list has anything in it
 *
 * @param items - The list to check
 * @returns True if the list has at least one item, false otherwise
 */
function isNonEmpty<T>(items: Array<T>): items is TNonEmptyArray<T> {
  return items.length > 0;
}

/**
 * @description
 * Read font data from the bytes of a data/fonts.dat: the stock file, a modified one or one made for another alphabet.
 * The file is read the way the game reads it, line by line and section by section, and then checked.
 * It has to give both tables their 208 widths, their unproportional width and their replacement space value,
 * every line of numbers has to hold all its numbers, and every number has to fit in a byte.
 * Whatever the game would also do with a file that fails those, such as carrying on with stale numbers, is not copied:
 * the file is refused with everything wrong with it, and half a table never comes back.
 * The file is not trusted to be a fonts.dat at all, and is not compared with the stock one here.
 *
 * @param bytes - The bytes of the file
 * @returns The font data and what is odd about the file, or an error that lists everything wrong with it and where
 */
export function parseFontData(bytes: Uint8Array): TResult<FontDataError, IParsedFontData> {
  const drafts = [createDraft(), createDraft()] as const;
  const reading: IReading = { bytes, position: 0, line: 1, drafts, draft: drafts[EFontTable.GOTHIC], problems: [], warnings: [] };

  for (let line = readLine(reading); isDefined(line); line = readLine(reading)) {
    readSection(reading, line);
  }

  const data = { tables: [toTable(reading, EFontTable.GOTHIC), toTable(reading, EFontTable.SUBTITLES)] } as const;

  return isNonEmpty(reading.problems)
    ? [new FontDataError(reading.problems), null]
    : [null, { data, warnings: reading.warnings }];
}
