import type { ISheetRange } from "../types/index.ts";



/**
 * @description
 * What a text of a sheet reads as
 */
interface IReadText {

  /**
   * @description
   * Where the text ends: after its closing quote, or at the end of its line when it has none
   */
  readonly end: number;

  /**
   * @description
   * The characters it holds
   */
  readonly value: string;

  /**
   * @description
   * Whether it has a closing quote
   */
  readonly closed: boolean;

  /**
   * @description
   * Where a backslash stands before something that is no escape
   */
  readonly invalid: ReadonlyArray<ISheetRange>;
}

/**
 * @description
 * The characters an escape of one letter gives
 */
const ESCAPES: Readonly<Record<string, string>> = {
  "\"": "\"",
  "\\": "\\",
  "n": "\n",
  "r": "\r",
  "t": "\t",
};

/**
 * @description
 * The largest code point there is
 */
const LAST_CODE_POINT = 0x10FFFF;

/**
 * @description
 * Read the escape that starts at a backslash
 *
 * @param source - The text of the sheet
 * @param start - Where the backslash stands
 * @returns The characters the escape gives and where it ends, or null if it is no escape
 */
function readEscape(source: string, start: number): readonly [value: string, end: number] | null {
  const letter = source.charAt(start + 1);

  if (Object.hasOwn(ESCAPES, letter)) {
    return [ESCAPES[letter] ?? "", start + 2];
  }

  const digits = /^u\{([\da-f]{1,6})\}/i.exec(source.slice(start + 1, start + 10));
  const code = Number.parseInt(digits?.[1] ?? "", 16);

  return digits !== null && code <= LAST_CODE_POINT ? [String.fromCodePoint(code), start + 1 + digits[0].length] : null;
}

/**
 * @description
 * Read a text of a sheet, from its opening quote.
 * A text holds any character as it is but a double quote, a backslash and a line end. A backslash starts an escape:
 * a quote, a backslash, n, r, t, or u and a code point in braces, of which one from D800 to DFFF gives that one
 * code unit. A backslash before anything else is told and kept as a backslash.
 * A text ends with its line: one that has no closing quote holds what stands up to there.
 * See "Texts" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @param start - Where the opening quote stands
 * @returns The characters of the text, where it ends, whether it is closed, and its backslashes that escape nothing
 */
export function readSheetText(source: string, start: number): IReadText {
  const invalid: Array<ISheetRange> = [];
  let value = "";
  let index = start + 1;

  while (index < source.length) {
    const character = source.charAt(index);

    if (character === "\"") {
      return { end: index + 1, value, closed: true, invalid };
    }

    if (character === "\n" || character === "\r") {
      break;
    }

    const escape = character === "\\" ? readEscape(source, index) : null;

    if (escape !== null) {
      value += escape[0];
      index = escape[1];
    }
    else {
      if (character === "\\") {
        // The backslash is told with what follows it on its line, so that the pair can be underlined.
        invalid.push({ start: index, end: index + (/^\\[^\r\n]/.test(source.slice(index, index + 2)) ? 2 : 1) });
      }

      value += character;
      index++;
    }
  }

  return { end: index, value, closed: false, invalid };
}

/**
 * @description
 * Check if a character is written as it is in a printed text.
 * They are the characters from U+0020 to U+007E and from U+00A1 to U+00FF, without U+00AD, the soft hyphen:
 * what can be seen, and every letter the game's fonts have. The list is fixed here and taken from no table
 * of Unicode, so that every engine prints the same.
 *
 * @param code - The code point of the character
 * @returns True if the character is written as it is, false if it is written as an escape
 */
function isPlain(code: number): boolean {
  return (code >= 0x20 && code <= 0x7E) || (code >= 0xA1 && code <= 0xFF && code !== 0xAD);
}

/**
 * @description
 * Write a text the way a printed sheet does, between double quotes.
 * A quote and a backslash get a backslash, and a line feed, a carriage return and a tab are \n, \r and \t.
 * The characters that can be seen are written as they are, and everything else as \u and its code point in braces,
 * in upper case with no zero in front: one escape for a code point, and one for half a surrogate pair
 * that has no partner. Reading it gives the same characters back, whatever they are.
 * See "The canonical form" in docs/dsl.md.
 *
 * @param value - The characters of the text
 * @returns The text as a sheet writes it
 */
export function formatSheetText(value: string): string {
  const written = Array.from(value, (character) => {
    const escape = Object.keys(ESCAPES).find(letter => ESCAPES[letter] === character);
    const code = character.codePointAt(0) ?? 0;

    if (escape !== undefined) {
      return `\\${escape}`;
    }

    return isPlain(code) ? character : `\\u{${code.toString(16).toUpperCase()}}`;
  });

  return `"${written.join("")}"`;
}
