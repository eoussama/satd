import type { TNullable } from "@eoussama/core";

import type { ISheetRange } from "../types/index.ts";

import { SHEET_INDENT } from "../consts/index.ts";



/**
 * @description
 * Find where a line ends
 *
 * @param source - The text
 * @param offset - A place on the line
 * @returns Where the end of the line is, before what ends it, or the end of the text if it is the last line
 */
export function findLineEnd(source: string, offset: number): number {
  const ending = /[\r\n]/g;

  ending.lastIndex = offset;

  return ending.exec(source)?.index ?? source.length;
}

/**
 * @description
 * Find where a line starts
 *
 * @param source - The text
 * @param offset - A place on the line
 * @returns Where the line starts, which is after what ends the line before it
 */
export function findLineStart(source: string, offset: number): number {
  let start = offset;

  // Back to the nearest line end and no further: a text that ends its lines one way has none of the other
  // to look for all the way to its start.
  while (start > 0 && source.charAt(start - 1) !== "\n" && source.charAt(start - 1) !== "\r") {
    start--;
  }

  return start;
}

/**
 * @description
 * Find the line before a line
 *
 * @param source - The text
 * @param lineStart - Where the line starts
 * @returns Where the line before it starts and ends, without what ends it, or null for the first line of the text
 */
export function findPreviousLine(source: string, lineStart: number): TNullable<ISheetRange> {
  if (lineStart === 0) {
    return null;
  }

  const end = lineStart - (source.slice(lineStart - 2, lineStart) === "\r\n" ? 2 : 1);

  return { start: findLineStart(source, end), end };
}

/**
 * @description
 * Step over what ends a line: a line feed, a carriage return and a line feed, or a lone carriage return
 *
 * @param source - The text
 * @param offset - Where the line ends
 * @returns Where the next line starts, or the same place if no line ends there
 */
export function skipLineEnding(source: string, offset: number): number {
  return offset + (/^(?:\r\n|[\r\n])/.exec(source.slice(offset, offset + 2))?.[0].length ?? 0);
}

/**
 * @description
 * Check if a stretch of text holds nothing but blanks
 *
 * @param text - The stretch, which holds no line end
 * @returns True if the stretch is empty or made of spaces and tabs, false otherwise
 */
export function isBlank(text: string): boolean {
  return /^[ \t]*$/.test(text);
}

/**
 * @description
 * Check if what is left of a line holds nothing that is read: blanks, and a comment that ends on the line if any.
 * A new line can then follow it, and whatever is written there stands apart from what the line holds.
 *
 * @param rest - What is left of the line, without what ends it
 * @returns True if nothing but blanks and a comment stands there, false otherwise
 */
export function isFreeRest(rest: string): boolean {
  return /^[ \t]*(?:\/\/.*|\/\*.*\*\/[ \t]*)?$/.test(rest);
}

/**
 * @description
 * Tell how the lines of a text end, so that what is written into it ends its lines the same way
 *
 * @param source - The text
 * @returns What ends its first line, or a line feed if it has one line only
 */
export function getLineEnding(source: string): string {
  return /\r\n|[\r\n]/.exec(source)?.[0] ?? "\n";
}

/**
 * @description
 * Tell what a line is indented by
 *
 * @param source - The text
 * @param offset - A place on the line
 * @returns The blanks the line starts with
 */
export function getIndent(source: string, offset: number): string {
  return /^[ \t]*/.exec(source.slice(findLineStart(source, offset), findLineEnd(source, offset)))?.[0] ?? "";
}

/**
 * @description
 * Tell what a text indents by: the blanks of the first of its lines that starts with any and holds something
 *
 * @param source - The text
 * @returns The blanks, or two spaces for a text that indents nothing
 */
export function getIndentUnit(source: string): string {
  return /^([ \t]+)\S/m.exec(source)?.[1] ?? SHEET_INDENT;
}
