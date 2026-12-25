import type { TNullable } from "@eoussama/core";

import type { ILine, TScanned } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { readString } from "./bytes.helper.ts";



/**
 * @description
 * The byte that ends a line
 */
const LINE_FEED = 10;

/**
 * @description
 * The first character the game keeps as it is when it cleans a line. It takes every one below it for a space.
 */
const FIRST_KEPT_CODE = 32;

/**
 * @description
 * The last character the game keeps as it is when it cleans a line.
 * It compares bytes as signed numbers, so every one above it is below zero, and a space too.
 */
const LAST_KEPT_CODE = 127;

/**
 * @description
 * What the game's reading of a value skips before the value: the characters C takes for white space
 */
const BLANKS = /^[ \t\n\v\f\r]+/;

/**
 * @description
 * How each letter of a format reads a value, the way the conversion of that letter in C's sscanf does:
 * what it takes of the text, and the value it makes of it.
 * The letter d is a whole number, x a whole number in hexadecimal, f a float of 32 bits,
 * and s a run of characters up to the next white space.
 */
const SCANNERS: Readonly<Partial<Record<string, { readonly pattern: RegExp; readonly convert: (text: string) => number | string }>>> = {
  d: { pattern: /^[+-]?\d+/, convert: text => Number.parseInt(text, 10) | 0 },
  x: { pattern: /^[+-]?(?:0x)?[\da-f]+/i, convert: text => Number.parseInt(text, 16) >>> 0 },
  f: { pattern: /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i, convert: text => Math.fround(Number.parseFloat(text)) },
  s: { pattern: /^[^ \t\n\v\f\r]+/, convert: text => text },
};

/**
 * @description
 * Take the lines out of one of the game's text files, the way the game does: each up to its line feed,
 * and no more than a number of bytes at once. A longer line comes in pieces, each of which the game takes for a line.
 *
 * @param bytes - The bytes of the file
 * @param limit - The most bytes the game reads of a line at once, which is taken for 1 when it is less
 * @returns The lines in order, each with its number in the file
 */
export function readLines(bytes: Uint8Array, limit: number): ReadonlyArray<ILine> {
  const lines: Array<ILine> = [];
  let position = 0;
  let number = 1;

  while (position < bytes.length) {
    const piece = bytes.subarray(position, position + Math.max(limit, 1));
    const feed = piece.indexOf(LINE_FEED);
    const length = feed === -1 ? piece.length : feed + 1;

    lines.push({ number, text: readString(piece, 0, feed === -1 ? piece.length : feed) });
    position += length;
    number += feed === -1 ? 0 : 1;
  }

  return lines;
}

/**
 * @description
 * Clean a line the way the game does before it looks at it, in its definition files and its lists:
 * every character below a space, every one above 127 and every comma becomes a space, and the spaces in front are dropped.
 * So the values of a line can be split at spaces, tabs or commas alike.
 *
 * @param text - The line, one character for each byte
 * @returns The line as the game looks at it
 */
export function cleanLine(text: string): string {
  const characters = Array.from(text, (character) => {
    const code = character.charCodeAt(0);

    return code < FIRST_KEPT_CODE || code > LAST_KEPT_CODE || character === "," ? " " : character;
  });

  return characters.join("").trimStart();
}

/**
 * @description
 * Read the values a line starts with, the way C's sscanf does, which is how the game reads a line:
 * one value for each letter of a format, each after any white space, up to the first that is not there.
 * The letter d reads a whole number, x a whole number in hexadecimal, f a float, and s the characters up to
 * the next white space. A number ends at the first character that is not part of it, so 77.93 read as a whole
 * number is 77, and the reading stops at what is left of it.
 *
 * @param text - The line
 * @param format - The letters of the values to read, in order
 * @returns The values that were read, which are fewer than the format has letters when the line does not hold them all
 */
export function scanValues(text: string, format: string): Array<number | string> {
  const values: Array<number | string> = [];
  let rest = text;

  for (const kind of format) {
    const scanner = SCANNERS[kind];
    const body = rest.replace(BLANKS, "");
    const match = scanner?.pattern.exec(body);

    if (isNil(scanner) || isNil(match)) {
      break;
    }

    values.push(scanner.convert(match[0]));
    rest = body.slice(match[0].length);
  }

  return values;
}

/**
 * @description
 * Read every value of a format from a line, or nothing: a line that does not hold them all gives null.
 * The values are read as scanValues reads them.
 *
 * @param text - The line
 * @param format - The letters of the values to read, in order
 * @returns The values, one for each letter of the format, or null if the line holds fewer
 */
export function scanLine<TFormat extends string>(text: string, format: TFormat): TNullable<TScanned<TFormat>> {
  const values = scanValues(text, format);

  return values.length === format.length ? (values as TScanned<TFormat>) : null;
}
