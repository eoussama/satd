import type { TNullable } from "@eoussama/core";

import type { TSheetProblemCode, TSheetTokenKind } from "../enums/index.ts";
import type { ISheetProblem, ISheetRange, ISheetToken, ISheetTokens } from "../types/index.ts";

import { ESheetProblemCode, ESheetTokenKind } from "../enums/index.ts";
import { parseSheetColor } from "./color.helper.ts";
import { findLineEnd } from "./line.helper.ts";
import { createSheetProblem } from "./problem.helper.ts";
import { readSheetText } from "./text.helper.ts";



/**
 * @description
 * Something wrong with a piece, and where
 */
interface IFault extends ISheetRange {

  /**
   * @description
   * What is wrong
   */
  readonly code: TSheetProblemCode;

  /**
   * @description
   * What is wrong and what was done about it, in plain words
   */
  readonly message: string;
}

/**
 * @description
 * A piece that was read: its kind, where it ends, what it holds, and what is wrong with it.
 * A piece with no kind is a run of characters that start nothing, which is skipped.
 */
interface IPiece {

  /**
   * @description
   * What kind of piece it is, or null for characters that start no piece
   */
  readonly kind: TNullable<TSheetTokenKind>;

  /**
   * @description
   * Where it ends
   */
  readonly end: number;

  /**
   * @description
   * What it holds once it is read, if it is a text, a number or a color
   */
  readonly value: TNullable<string | number>;

  /**
   * @description
   * What is wrong with it
   */
  readonly faults: ReadonlyArray<IFault>;
}

/**
 * @description
 * The characters that are a piece each
 */
const PUNCTUATION = "{}:;,()+-*/";

/**
 * @description
 * The spaces of Unicode beside the one of ASCII. They look like it, so whoever typed one does not know: a Mac types
 * a U+00A0 for a space while Option is held, which many keyboards need for a brace, and text that is pasted brings others.
 */
const SPACES = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/;

/**
 * @description
 * Check if a character is a blank or ends a line
 *
 * @param character - The character
 * @returns True if nothing of a piece is made of it, false otherwise
 */
function isSpace(character: string): boolean {
  return character === " " || character === "\t" || character === "\n" || character === "\r" || (character > "\u007F" && SPACES.test(character));
}

/**
 * @description
 * Take the run of characters that stands at a place
 *
 * @param source - The text of the sheet
 * @param start - The place
 * @param pattern - What the run is made of, a pattern that matches at one place only
 * @returns The run, which is empty if the place does not start one
 */
function matchAt(source: string, start: number, pattern: RegExp): string {
  pattern.lastIndex = start;

  return pattern.exec(source)?.[0] ?? "";
}

/**
 * @description
 * Check if a piece starts at a place
 *
 * @param source - The text of the sheet
 * @param start - The place, which holds neither a blank nor a line end
 * @returns True if a piece starts there, false if what stands there starts nothing
 */
function isPieceStart(source: string, start: number): boolean {
  const character = source.charAt(start);
  const next = source.charAt(start + 1);

  if (character === "$") {
    return /[a-z_]/i.test(next);
  }

  if (character === "@") {
    return /[a-z_]/i.test(next);
  }

  if (character === ".") {
    return /\d/.test(next);
  }

  return /[\w"'#]/.test(character) || PUNCTUATION.includes(character);
}

/**
 * @description
 * Read a comment
 *
 * @param source - The text of the sheet
 * @param start - Where its two first characters stand
 * @param lastClose - Where the last asterisk and slash of the sheet stand, after which no comment can be closed
 * @returns The comment. One that opens with an asterisk and is never closed ends with its line, and is told.
 */
function readComment(source: string, start: number, lastClose: number): IPiece {
  // Looking for the end of a comment past the last one there is would go through the rest of the sheet for nothing,
  // once for every comment that is left open.
  const close = source.startsWith("/*", start) && start + 2 <= lastClose ? source.indexOf("*/", start + 2) : -1;
  const isOpen = source.startsWith("/*", start) && close === -1;
  const faults = isOpen
    ? [{ code: ESheetProblemCode.UNTERMINATED_COMMENT, message: "This comment is not closed. It was taken to end with its line.", start, end: start + 2 }]
    : [];

  return { kind: ESheetTokenKind.COMMENT, end: close === -1 ? findLineEnd(source, start) : close + 2, value: null, faults };
}

/**
 * @description
 * Read a text between double quotes
 *
 * @param source - The text of the sheet
 * @param start - Where its opening quote stands
 * @returns The text, with what is wrong with it: a backslash that escapes nothing, or no closing quote
 */
function readText(source: string, start: number): IPiece {
  const { closed, end, invalid, value } = readSheetText(source, start);
  const faults: Array<IFault> = invalid.map(range => ({
    ...range,
    code: ESheetProblemCode.INVALID_ESCAPE,
    message: `A backslash starts an escape, and ${source.slice(range.start, range.end)} is none. It was kept as a backslash: write \\\\ for one.`,
  }));

  if (!closed) {
    faults.push({ code: ESheetProblemCode.UNTERMINATED_TEXT, message: "This text has no closing quote on its line. It was read up to the end of the line.", start, end });
  }

  return { kind: ESheetTokenKind.TEXT, end, value, faults };
}

/**
 * @description
 * Read what stands between single quotes, which a sheet does not take for a text
 *
 * @param source - The text of the sheet
 * @param start - Where the opening quote stands
 * @returns A piece that is no value, up to the closing quote or to the end of the line
 */
function readSingleQuoted(source: string, start: number): IPiece {
  const run = matchAt(source, start, /'[^'\r\n]*'?/y);
  const end = start + run.length;

  return {
    kind: ESheetTokenKind.INVALID,
    end,
    value: null,
    faults: [{ code: ESheetProblemCode.INVALID_TEXT, message: "A text is written between double quotes.", start, end }],
  };
}

/**
 * @description
 * Read a color: a hash or 0x, and the letters, digits and underscores that follow at once
 *
 * @param source - The text of the sheet
 * @param start - Where the hash or the zero stands
 * @returns The color, or a piece that is no value when the run is not one
 */
function readColor(source: string, start: number): IPiece {
  const run = matchAt(source, start, /(?:#|0x)\w*/iy);
  const end = start + run.length;
  const color = parseSheetColor(run);
  const expected = run.startsWith("#")
    ? "A color has 3, 4, 6 or 8 hexadecimal digits after the #."
    : "A color after 0x has all eight digits, 0xRRGGBBAA, since Pawn reads a shorter one as another color. Write # for one of six.";

  if (color === null) {
    return { kind: ESheetTokenKind.INVALID, end, value: null, faults: [{ code: ESheetProblemCode.INVALID_COLOR, message: `"${run}" is not a color. ${expected}`, start, end }] };
  }

  return { kind: ESheetTokenKind.COLOR, end, value: color, faults: [] };
}

/**
 * @description
 * Read a number: digits, a point among them or in front, and whatever runs on at once
 *
 * @param source - The text of the sheet
 * @param start - Where its first digit or its point stands
 * @returns The number, or a piece that is no value when a letter, an underscore, a second point or a percent sign runs on
 */
function readNumber(source: string, start: number): IPiece {
  const run = matchAt(source, start, /[\w.%]+/y);
  const end = start + run.length;

  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(run)) {
    return {
      kind: ESheetTokenKind.INVALID,
      end,
      value: null,
      faults: [{ code: ESheetProblemCode.INVALID_NUMBER, message: `"${run}" is not a number. A number is digits, with a point among them if it has a fraction: it has no unit and no exponent.`, start, end }],
    };
  }

  return { kind: ESheetTokenKind.NUMBER, end, value: Number(run), faults: [] };
}

/**
 * @description
 * Name characters that start no piece as they are read: as they stand, or by their numbers when there is nothing to see of them
 *
 * @param run - The characters
 * @returns What to call them
 */
function describeRun(run: string): string {
  if (/[^\p{C}\p{Z}]/u.test(run)) {
    return run;
  }

  return `A character that does not show, U+${(run.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")},`;
}

/**
 * @description
 * Read characters that start no piece, up to the next blank or the next piece
 *
 * @param source - The text of the sheet
 * @param start - Where the first of them stands
 * @returns A run that is no piece, told as one problem however long it is
 */
function readUnexpected(source: string, start: number): IPiece {
  let end = start + 1;

  while (end < source.length && !isSpace(source.charAt(end)) && !isPieceStart(source, end)) {
    end++;
  }

  return {
    kind: null,
    end,
    value: null,
    faults: [{ code: ESheetProblemCode.UNEXPECTED_CHARACTER, message: `${describeRun(source.slice(start, end))} starts nothing a sheet has. It was skipped.`, start, end }],
  };
}

/**
 * @description
 * Read the piece that starts at a place where there is neither a blank nor a line end
 *
 * @param source - The text of the sheet
 * @param start - Where the piece starts
 * @param lastClose - Where the last asterisk and slash of the sheet stand
 * @returns The piece
 */
function readPiece(source: string, start: number, lastClose: number): IPiece {
  const character = source.charAt(start);

  if (source.startsWith("//", start) || source.startsWith("/*", start)) {
    return readComment(source, start, lastClose);
  }

  if (!isPieceStart(source, start)) {
    return readUnexpected(source, start);
  }

  if (character === "\"") {
    return readText(source, start);
  }

  if (character === "'") {
    return readSingleQuoted(source, start);
  }

  if (character === "#" || /^0x/i.test(source.slice(start, start + 2))) {
    return readColor(source, start);
  }

  if (/[\d.]/.test(character)) {
    return readNumber(source, start);
  }

  if (PUNCTUATION.includes(character)) {
    return { kind: ESheetTokenKind.PUNCTUATION, end: start + 1, value: null, faults: [] };
  }

  if (character === "$") {
    return { kind: ESheetTokenKind.VARIABLE, end: start + matchAt(source, start, /\$\w+(?:\.[a-z_]\w*)?/iy).length, value: null, faults: [] };
  }

  if (character === "@") {
    return { kind: ESheetTokenKind.AT_WORD, end: start + matchAt(source, start, /@[\w-]+/y).length, value: null, faults: [] };
  }

  return { kind: ESheetTokenKind.WORD, end: start + matchAt(source, start, /[\w-]+/y).length, value: null, faults: [] };
}

/**
 * @description
 * Take the text of a sheet apart into its pieces.
 * It never stops and never throws: a text ends with its line, a comment that nothing closes ends with its line,
 * and characters that start nothing are skipped. Each is told as a problem.
 * A U+FEFF at the very start is skipped. A line ends at a line feed, at a carriage return and a line feed,
 * or at a lone carriage return. Comments are among the pieces, for an editor to color:
 * whoever reads the sheet leaves them out.
 * A variable can have the word of a palette before its name, and a point between the two.
 * See "The text" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @returns The pieces in the order they stand in the text, and what is wrong with them
 */
export function tokenizeSheet(source: string): ISheetTokens {
  const tokens: Array<ISheetToken> = [];
  const problems: Array<ISheetProblem> = [];
  const lastClose = source.lastIndexOf("*/");
  let index = source.startsWith("\uFEFF") ? 1 : 0;
  let line = 1;
  let lineStart = 0;
  let breaks = true;

  while (index < source.length) {
    const character = source.charAt(index);

    if (character === "\n" || character === "\r") {
      index += source.startsWith("\r\n", index) ? 2 : 1;
      line++;
      lineStart = index;
      breaks = true;
    }
    else if (isSpace(character)) {
      index++;
    }
    else {
      const { end, faults, kind, value } = readPiece(source, index, lastClose);
      const place = { start: index, end, line, column: index - lineStart + 1 };

      // One at a time: a text can hold more backslashes that escape nothing than a call takes arguments.
      for (const fault of faults) {
        problems.push(createSheetProblem(fault.code, fault.message, place, fault.start, fault.end));
      }

      if (kind !== null) {
        tokens.push({ ...place, kind, breaks, value });
      }

      if (kind === ESheetTokenKind.COMMENT) {
        // A comment can run over lines. They are counted, and do not part the pieces around the comment.
        const inside = source.slice(index, end);
        const endings = inside.match(/\r\n|[\r\n]/g) ?? [];

        line += endings.length;
        lineStart = endings.length === 0 ? lineStart : index + Math.max(inside.lastIndexOf("\n"), inside.lastIndexOf("\r")) + 1;
      }
      else if (kind !== null) {
        breaks = false;
      }

      index = end;
    }
  }

  return { tokens, problems };
}
