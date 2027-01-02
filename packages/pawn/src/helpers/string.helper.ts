import type { TNullable } from "@eoussama/core";

import type { IStringOptions } from "../types/index.ts";

import { EAccentStyle } from "../enums/index.ts";
import { toCp1252Byte, toCp1252Character } from "./encoding.helper.ts";



/**
 * @description
 * The cells the escapes of one letter stand for
 */
const ESCAPES: Readonly<Record<string, number>> = {
  "a": 7,
  "b": 8,
  "e": 27,
  "f": 12,
  "n": 10,
  "r": 13,
  "t": 9,
  "v": 11,
  "\\": 92,
  "'": 39,
  "\"": 34,
  "%": 37,
};

/**
 * @description
 * A cell read from the text of a string, and where the reading goes on
 */
type TRead = readonly [cell: number, next: number];

/**
 * @description
 * Write a byte as an escape in hexadecimal, with the semicolon that keeps the next character out of the number
 *
 * @param byte - The byte to write
 * @returns The escape, such as \xAE;
 */
export function toEscape(byte: number): string {
  return `\\x${byte.toString(16).toUpperCase().padStart(2, "0")};`;
}

/**
 * @description
 * The bytes that are always escaped, a long dash and a yen in Windows-1252: where a computer has Japanese letters, code that is copied has a backslash in the place of them
 */
const SLASHED: ReadonlySet<number> = new Set([0x97, 0xA5]);

/**
 * @description
 * Write one byte of a string
 *
 * @param byte - The byte to write, a whole number from 0 to 255
 * @param options - How the string is written
 * @returns The byte as it stands between the quotes
 */
function formatByte(byte: number, options: IStringOptions): string {
  const character = toCp1252Character(byte);

  if (byte === 34 || byte === 92) {
    return `\\${character}`;
  }

  if (byte === 37 && options.format) {
    return "%%";
  }

  if (byte >= 32 && byte <= 126) {
    return character;
  }

  // The five bytes Windows-1252 has no character at are control characters there, as every byte below 32 is.
  return options.accents === EAccentStyle.RAW && character.charCodeAt(0) >= 0xA0 && !SLASHED.has(byte) ? character : toEscape(byte);
}

/**
 * @description
 * Write bytes as a string of Pawn code, between quotes.
 * A quote and a backslash are escaped, since the backslash is the compiler's escape character.
 * A byte below 32, and 127, is always written as an escape.
 *
 * @param bytes - The bytes of the string, whole numbers of which the low 8 bits are written
 * @param options - How the string is written. A byte above 127 is escaped and a percent sign is written once,
 * unless they say otherwise
 * @returns The string as Pawn code
 */
export function formatString(bytes: ReadonlyArray<number>, options: Partial<IStringOptions> = {}): string {
  const { accents = EAccentStyle.ESCAPED, format = false } = options;

  return `"${bytes.map(byte => formatByte(byte & 0xFF, { accents, format })).join("")}"`;
}

/**
 * @description
 * Skip a line that is joined to the next one: a backslash, any blanks, the end of the line, and the blanks the
 * next line starts with. The compiler joins such lines before it reads anything else, a string included.
 *
 * @param text - The text being read
 * @param index - Where the backslash would be
 * @returns Where the text goes on after the joined lines, or the same place if no line is joined there
 */
export function skipJoinedLine(text: string, index: number): number {
  const pattern = /\\[ \t]*(?:\r\n|\n|\r)[ \t]*/y;

  pattern.lastIndex = index;

  return index + (pattern.exec(text)?.[0].length ?? 0);
}

/**
 * @description
 * Read the number of an escape, which takes every digit that follows and a semicolon after them
 *
 * @param text - The text being read
 * @param index - Where the digits start
 * @param digits - The digits of the base the number is in, in lower case and in order
 * @returns The number and where the text goes on
 */
function readNumber(text: string, index: number, digits: string): TRead {
  let cell = 0;
  let next = index;

  while (next < text.length && digits.includes(text.charAt(next).toLowerCase())) {
    cell = (Math.imul(cell, digits.length) + digits.indexOf(text.charAt(next).toLowerCase())) | 0;
    next += 1;
  }

  return [cell, text.charAt(next) === ";" ? next + 1 : next];
}

/**
 * @description
 * Read the escape that follows a backslash
 *
 * @param text - The text being read
 * @param index - Where the character after the backslash is
 * @returns The cell the escape stands for and where the text goes on, or null if it is not an escape
 */
function readEscape(text: string, index: number): TNullable<TRead> {
  const character = text.charAt(index);
  const cell = ESCAPES[character];

  if (cell !== undefined) {
    return [cell, index + 1];
  }

  if (character === "x") {
    return readNumber(text, index + 1, "0123456789abcdef");
  }

  return /\d/.test(character) ? readNumber(text, index, "0123456789") : null;
}

/**
 * @description
 * Read one character of a string or of a character constant as the cell the compiler makes of it.
 * A character above 127 is read as the byte Windows-1252 has it at, which is the byte of an ANSI file,
 * and failing that as its own number when that is a byte.
 *
 * @param text - The text being read
 * @param index - Where the character is
 * @param isRaw - Whether a backslash is a character like any other
 * @returns The cell and where the text goes on, or null if the character is a bad escape or gives no byte
 */
function readCharacter(text: string, index: number, isRaw: boolean): TNullable<TRead> {
  const character = text.charAt(index);
  const code = character.charCodeAt(0);

  if (character === "\\" && !isRaw) {
    return readEscape(text, index + 1);
  }

  const byte = toCp1252Byte(character) ?? (code <= 0xFF ? code : null);

  return byte === null ? null : [byte, index + 1];
}

/**
 * @description
 * Read what stands between two quotes as cells
 *
 * @param text - The text between the quotes
 * @param isRaw - Whether a backslash is a character like any other
 * @returns The cells, or null if the text holds a bad escape or a character that gives no byte
 */
function readCells(text: string, isRaw: boolean): TNullable<Array<number>> {
  const cells: Array<number> = [];
  let index = skipJoinedLine(text, 0);

  while (index < text.length) {
    const read = readCharacter(text, index, isRaw);

    if (read === null) {
      return null;
    }

    cells.push(read[0]);
    index = skipJoinedLine(text, read[1]);
  }

  return cells;
}

/**
 * @description
 * Read a string of Pawn code as the bytes the server makes of it.
 * The string may be packed, with an exclamation mark in front, or raw, with a backslash in front, in which
 * case nothing in it is an escape. The server keeps the low 8 bits of each cell, and a string ends at the
 * first byte that is zero.
 *
 * @param text - The string as written, from what stands before its first quote to its last quote
 * @returns The bytes, or null if the text is not a whole string, or holds a bad escape or a character that
 * gives no byte
 */
export function parseString(text: string): TNullable<Array<number>> {
  const match = /^(!?\\?|\\!)"(.*)"$/s.exec(text);

  if (match === null) {
    return null;
  }

  const [, prefix = "", body = ""] = match;
  const bytes = readCells(body, prefix.includes("\\"))?.map(cell => cell & 0xFF) ?? null;
  const end = bytes?.indexOf(0) ?? -1;

  return bytes !== null && end !== -1 ? bytes.slice(0, end) : bytes;
}

/**
 * @description
 * Read a character constant of Pawn code, such as 'A' or '\n', as the cell it stands for
 *
 * @param text - The constant as written, between its two single quotes
 * @returns The cell, or null if the text is not one character between single quotes
 */
export function parseCharacter(text: string): TNullable<number> {
  const cells = /^'.+'$/s.test(text) ? readCells(text.slice(1, -1), false) : null;
  const [cell = null, ...others] = cells ?? [];

  return others.length === 0 ? cell : null;
}
