import type { TPawnTokenKind } from "../enums/index.ts";
import type { IPawnLocatedIssue, IPawnRange, IPawnToken, IPawnTokens } from "../types/index.ts";

import { EPawnIssueCode, EPawnTokenKind } from "../enums/index.ts";
import { createLocatedIssue } from "./issue.helper.ts";
import { skipJoinedLine } from "./string.helper.ts";
import { tokenAt } from "./syntax.helper.ts";



/**
 * @description
 * The operators of more than one character, the longer ones before the ones they start with
 */
const OPERATOR = />>>=|<<=|>>=|>>>|\.\.\.|[=!<>+\-*/%&|^]=|&&|\|\||\+\+|--|<<|>>|::|\.\./y;

/**
 * @description
 * The characters that are a piece of their own whatever stands behind them, which about half the pieces of a script are
 */
const SINGLES = "(),;[]{}";

/**
 * @description
 * A name: letters, digits, underscores and at signs, no digit first. Two colons between two of them make one name of both,
 * as in JB::Logo, which a script writes for JB_Logo with #define JB:: JB_.
 */
const NAME = /[a-z_@][\w@]*(?:::[a-z_@][\w@]*)*/iy;

/**
 * @description
 * A number in any base, or a float
 */
const NUMBER = /0x[\da-f_]*|0b[01_]*|\d[\d_]*(?:\.\d[\d_]*(?:e-?\d+)?)?/iy;

/**
 * @description
 * What a string starts with: its quote, and in front of it what makes it packed or raw
 */
const STRING_START = /(?:!\\?|\\!?)?"/y;

/**
 * @description
 * The end of a line
 */
const LINE_END = /[\r\n]/g;

/**
 * @description
 * Code while it is taken apart: what was found of it so far, and how far the reading has come
 */
interface IReading {

  /**
   * @description
   * The code
   */
  readonly source: string;

  /**
   * @description
   * The pieces read so far
   */
  readonly tokens: Array<IPawnToken>;

  /**
   * @description
   * Where the comments found so far are
   */
  readonly comments: Array<IPawnRange>;

  /**
   * @description
   * What is wrong with the code read so far
   */
  readonly issues: Array<IPawnLocatedIssue>;

  /**
   * @description
   * Where the reading goes on
   */
  index: number;

  /**
   * @description
   * The line the reading is on, counted from 0, with lines joined by a backslash counted as one
   */
  line: number;

  /**
   * @description
   * Whether the rest of the line is the message of a #warning or of an #error.
   * It is in plain words and not code: an apostrophe in it opens no string.
   */
  isMessage: boolean;
}

/**
 * @description
 * Find where a line ends
 *
 * @param source - The code
 * @param start - A place on the line
 * @returns Where the end of the line is, or the end of the code if it is the last line
 */
function findLineEnd(source: string, start: number): number {
  LINE_END.lastIndex = start;

  return LINE_END.exec(source)?.index ?? source.length;
}

/**
 * @description
 * Find where what a pattern describes ends
 *
 * @param source - The code
 * @param start - Where it would start
 * @param pattern - What it is, a pattern that matches at one place only
 * @returns Where it ends, or -1 if it does not stand there
 */
function findEnd(source: string, start: number, pattern: RegExp): number {
  pattern.lastIndex = start;

  return pattern.test(source) ? pattern.lastIndex : -1;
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
 * Add the piece that starts where the reading is, and go on behind it
 *
 * @param reading - The code being read
 * @param kind - What kind of piece it is
 * @param end - Where it ends
 */
function addPiece(reading: IReading, kind: TPawnTokenKind, end: number): void {
  const { source, index: start, line } = reading;

  reading.tokens.push({ kind, text: source.slice(start, end), start, end, line });
  reading.index = end;
}

/**
 * @description
 * Read a text between quotes, and tell of one that is not closed on its line
 *
 * @param reading - The code being read, at the start of the text
 * @param kind - Whether it is a string or a character constant
 * @param quote - Where its opening quote is, which is behind what makes a string packed or raw
 */
function readQuoted(reading: IReading, kind: TPawnTokenKind, quote: number): void {
  const { source, index: start } = reading;
  const [end, isClosed] = findQuoteEnd(source, quote, source.slice(start, quote).includes("\\"));

  addPiece(reading, kind, end);

  if (!isClosed) {
    reading.issues.push(createLocatedIssue(EPawnIssueCode.UNTERMINATED_STRING, "A text between quotes is not closed on its line.", { start, end }));
  }
}

/**
 * @description
 * Check if the pieces read so far end with #warning or #error at the start of a line, which a message follows
 *
 * @param tokens - The pieces read so far
 * @returns True if the rest of the line is a message, false otherwise
 */
function startsMessage(tokens: ReadonlyArray<IPawnToken>): boolean {
  const word = tokenAt(tokens, tokens.length - 1);
  const sign = tokenAt(tokens, tokens.length - 2);

  return (word.text === "warning" || word.text === "error") && sign.text === "#" && sign.line === word.line && tokenAt(tokens, tokens.length - 3).line !== sign.line;
}

/**
 * @description
 * Read the piece that starts where the reading is, which is neither a blank nor a comment
 *
 * @param reading - The code being read
 */
function readPiece(reading: IReading): void {
  const { source, index } = reading;
  const character = source.charAt(index);

  if (SINGLES.includes(character)) {
    addPiece(reading, EPawnTokenKind.PUNCTUATOR, index + 1);

    return;
  }

  const name = findEnd(source, index, NAME);

  if (name !== -1) {
    addPiece(reading, EPawnTokenKind.IDENTIFIER, name);
    reading.isMessage = startsMessage(reading.tokens);
  }
  else if (character >= "0" && character <= "9") {
    addPiece(reading, EPawnTokenKind.NUMBER, findEnd(source, index, NUMBER));
  }
  else if (character === "'") {
    readQuoted(reading, EPawnTokenKind.CHARACTER, index);
  }
  else {
    const quote = findEnd(source, index, STRING_START) - 1;

    if (quote >= index) {
      readQuoted(reading, EPawnTokenKind.STRING, quote);
    }
    else {
      addPiece(reading, EPawnTokenKind.PUNCTUATOR, Math.max(findEnd(source, index, OPERATOR), index + 1));
    }
  }
}

/**
 * @description
 * Pass over a comment between a slash with an asterisk and an asterisk with a slash, and count the lines it goes
 * over. One that is never closed goes on to the end of the code, and is told of.
 *
 * @param reading - The code being read, at the start of the comment
 */
function skipBlockComment(reading: IReading): void {
  const { source, index: start } = reading;
  const close = source.indexOf("*/", start + 2);
  const end = close === -1 ? source.length : close + 2;
  const lines = source.slice(start, end).split(/\r\n|\r|\n/).length - 1;

  reading.comments.push({ start, end });
  reading.index = end;
  reading.line += lines;
  reading.isMessage &&= lines === 0;

  if (close === -1) {
    reading.issues.push(createLocatedIssue(EPawnIssueCode.UNTERMINATED_COMMENT, "A comment that starts with /* is never closed, so nothing after it is read.", { start, end }));
  }
}

/**
 * @description
 * Pass over what is not code: blanks, ends of lines, lines joined by a backslash, comments of both kinds,
 * and the message of a #warning or of an #error, which goes on to the end of its line. A comment in a message
 * is one to the compiler, whatever quotes stand around it.
 *
 * @param reading - The code being read
 */
function skipBlanks(reading: IReading): void {
  const { source } = reading;

  while (reading.index < source.length) {
    const { index } = reading;
    const character = source.charAt(index);
    const next = character === "/" ? source.charAt(index + 1) : "";
    const joined = character === "\\" ? skipJoinedLine(source, index) : index;

    if (character === "\n" || character === "\r") {
      reading.index += source.startsWith("\r\n", index) ? 2 : 1;
      reading.line += 1;
      reading.isMessage = false;
    }
    else if (joined !== index) {
      reading.index = joined;
    }
    else if (next === "/") {
      reading.index = findLineEnd(source, index);
      reading.comments.push({ start: index, end: reading.index });
    }
    else if (next === "*") {
      skipBlockComment(reading);
    }
    else if (character <= " " || reading.isMessage) {
      reading.index += 1;
    }
    else {
      break;
    }
  }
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
  const reading: IReading = { source, tokens: [], comments: [], issues: [], index: 0, line: 0, isMessage: false };
  const { tokens, comments, issues } = reading;

  while (reading.index < source.length) {
    skipBlanks(reading);

    if (reading.index < source.length) {
      readPiece(reading);
    }
  }

  return { tokens, comments, issues };
}
