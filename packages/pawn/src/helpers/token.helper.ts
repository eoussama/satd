import type { TNullable } from "@eoussama/core";

import type { TPawnIssueCode, TPawnTokenKind } from "../enums/index.ts";
import type { IPawnLocatedIssue, IPawnRange, IPawnToken, IPawnTokens } from "../types/index.ts";

import { EPawnIssueCode, EPawnTokenKind } from "../enums/index.ts";
import { createLocatedIssue } from "./issue.helper.ts";
import { skipJoinedLine } from "./string.helper.ts";



/**
 * @description
 * The operators of more than one character, the longer ones before the ones they start with
 */
const OPERATORS: ReadonlyArray<string> = [">>>=", "<<=", ">>=", ">>>", "...", "==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<", ">>", "::", ".."];

/**
 * @description
 * A piece that was read: its kind, where it ends, and what is wrong with it if anything is
 */
type TPiece = readonly [kind: TPawnTokenKind, end: number, problem: TNullable<TPawnIssueCode>];

/**
 * @description
 * What was passed over between two pieces: where the next piece starts, how many lines ended on the way,
 * and where a comment that is never closed starts, if there is one
 */
type TGap = readonly [next: number, lines: number, open: TNullable<number>];

/**
 * @description
 * Find where a line ends
 *
 * @param source - The code
 * @param start - A place on the line
 * @returns Where the end of the line is, or the end of the code if it is the last line
 */
function findLineEnd(source: string, start: number): number {
  const ending = /[\r\n]/g;

  ending.lastIndex = start;

  return ending.exec(source)?.index ?? source.length;
}

/**
 * @description
 * Find where a run of characters ends
 *
 * @param source - The code
 * @param start - Where the run starts
 * @param pattern - What the run is made of, a pattern that matches at one place only and matches at the start
 * @returns Where the run ends, which is at least one character on
 */
function findEnd(source: string, start: number, pattern: RegExp): number {
  pattern.lastIndex = start;
  pattern.test(source);

  return Math.max(pattern.lastIndex, start + 1);
}

/**
 * @description
 * Find where a text between quotes ends.
 * A backslash keeps the character after it out of consideration unless the text is raw, a line joined to the
 * next one by a backslash goes on, and the end of any other line ends a text that was not closed.
 *
 * @param source - The code
 * @param start - Where the opening quote is
 * @param isRaw - Whether a backslash is a character like any other
 * @returns Where the text ends, and whether it is closed there
 */
function findQuoteEnd(source: string, start: number, isRaw: boolean): readonly [end: number, isClosed: boolean] {
  const quote = source.charAt(start);
  let index = start + 1;

  while (index < source.length) {
    const character = source.charAt(index);
    const joined = character === "\\" ? skipJoinedLine(source, index) : index;

    if (joined !== index) {
      index = joined;
    }
    else if (character === quote) {
      return [index + 1, true];
    }
    else if (character === "\n" || character === "\r") {
      return [index, false];
    }
    else {
      index += character === "\\" && !isRaw ? 2 : 1;
    }
  }

  return [source.length, false];
}

/**
 * @description
 * Read the piece that starts at a place where there is neither a blank nor a comment
 *
 * @param source - The code
 * @param start - Where the piece starts
 * @returns The kind of the piece, where it ends, and what is wrong with it if anything is
 */
function readPiece(source: string, start: number): TPiece {
  const prefix = /^(?:!\\?|\\!?)?"/.exec(source.slice(start, start + 3))?.[0];
  const character = source.charAt(start);

  if (prefix !== undefined) {
    const [end, isClosed] = findQuoteEnd(source, start + prefix.length - 1, prefix.includes("\\"));

    return [EPawnTokenKind.STRING, end, isClosed ? null : EPawnIssueCode.UNTERMINATED_STRING];
  }

  if (character === "'") {
    const [end, isClosed] = findQuoteEnd(source, start, false);

    return [EPawnTokenKind.CHARACTER, end, isClosed ? null : EPawnIssueCode.UNTERMINATED_STRING];
  }

  if (/\d/.test(character)) {
    return [EPawnTokenKind.NUMBER, findEnd(source, start, /0x[\da-f_]*|0b[01_]*|\d[\d_]*(?:\.\d[\d_]*(?:e-?\d+)?)?/iy), null];
  }

  if (/[a-z_@]/i.test(character)) {
    return [EPawnTokenKind.IDENTIFIER, findEnd(source, start, /[\w@]+/y), null];
  }

  return [EPawnTokenKind.PUNCTUATOR, start + (OPERATORS.find(operator => source.startsWith(operator, start))?.length ?? 1), null];
}

/**
 * @description
 * Pass over what is not code: blanks, ends of lines, lines joined by a backslash, comments of both kinds,
 * and the message of a #warning or of an #error, which goes on to the end of its line. A comment in a message
 * is one to the compiler, whatever quotes stand around it.
 *
 * @param source - The code
 * @param start - Where to look from
 * @param isMessage - Whether the rest of the line is a message
 * @param comments - Where the comments found so far are, which new ones are added to
 * @returns Where the next piece of code starts, how many lines ended on the way, and where a comment that is
 * never closed starts, if there is one
 */
function skipBlanks(source: string, start: number, isMessage: boolean, comments: Array<IPawnRange>): TGap {
  let index = start;
  let lines = 0;

  while (index < source.length) {
    const character = source.charAt(index);
    const joined = character === "\\" ? skipJoinedLine(source, index) : index;
    const close = source.startsWith("/*", index) ? source.indexOf("*/", index + 2) : null;

    if (joined !== index) {
      index = joined;
    }
    else if (source.startsWith("//", index)) {
      const end = findLineEnd(source, index);

      comments.push({ start: index, end });
      index = end;
    }
    else if (close === -1) {
      comments.push({ start: index, end: source.length });

      return [source.length, lines, index];
    }
    else if (close !== null) {
      comments.push({ start: index, end: close + 2 });
      lines += source.slice(index, close).split(/\r\n|\r|\n/).length - 1;
      index = close + 2;
    }
    else if (character === "\n" || character === "\r") {
      index += source.startsWith("\r\n", index) ? 2 : 1;
      lines += 1;
    }
    else if (character <= " " || (isMessage && lines === 0)) {
      index += 1;
    }
    else {
      break;
    }
  }

  return [index, lines, null];
}

/**
 * @description
 * Check if the pieces read so far end with #warning or #error at the start of a line.
 * What follows on that line is a message in plain words, not code: an apostrophe in it opens no string.
 *
 * @param tokens - The pieces read so far
 * @returns True if the rest of the line is a message, false otherwise
 */
function startsMessage(tokens: ReadonlyArray<IPawnToken>): boolean {
  const [word, sign, before] = tokens.slice(-3).toReversed();
  const isFirst = before?.line !== sign?.line;

  return isFirst && sign?.text === "#" && sign.line === word?.line && (word.text === "warning" || word.text === "error");
}

/**
 * @description
 * Take Pawn code apart into its pieces, the way the compiler's own reader would: comments of both kinds and
 * blanks are passed over, a string is one piece whatever it holds, lines joined by a backslash are one line,
 * and the message of a #warning or of an #error is not code. Where the comments are is told beside the pieces.
 * Nothing makes it fail. Code that is cut off in a comment or in a string gives the pieces before it and an issue.
 *
 * @param source - The code to take apart
 * @returns The pieces, the comments and the issues
 */
export function tokenize(source: string): IPawnTokens {
  const tokens: Array<IPawnToken> = [];
  const comments: Array<IPawnRange> = [];
  const issues: Array<IPawnLocatedIssue> = [];
  let line = 0;
  let index = 0;
  let isMessage = false;

  while (index < source.length) {
    const [start, lines, open] = skipBlanks(source, index, isMessage, comments);

    line += lines;
    index = start;

    if (open !== null) {
      issues.push(createLocatedIssue(EPawnIssueCode.UNTERMINATED_COMMENT, "A comment that starts with /* is never closed, so nothing after it is read.", { start: open, end: source.length }));
    }

    if (start < source.length) {
      const [kind, end, problem] = readPiece(source, start);

      tokens.push({ kind, text: source.slice(start, end), start, end, line });
      index = end;
      isMessage = startsMessage(tokens);

      if (problem !== null) {
        issues.push(createLocatedIssue(problem, "A text between quotes is not closed on its line.", { start, end }));
      }
    }
  }

  return { tokens, comments, issues };
}
