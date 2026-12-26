import { DOUBLE_QUOTES, ODD_SPACES, SINGLE_QUOTES } from "../consts/character.const.ts";
import { toMinus, toPlainCharacter, toPlainText } from "./plain.helper.ts";



/*
 * What is meant by code that is pasted or read from a file: the text of a document, the JSON of a project, and Pawn.
 * All three have texts between double quotes with a backslash in front of what is escaped, and comments as C has them.
 * What stands in a text is what a player reads, so it is told apart from the code around it:
 *
 * - Outside of texts, whatever only looks like a character of ASCII is that character. None of the three knows any other there.
 *   A long dash is a minus in the text of a document, which has no two hyphens in a row, and two of them in Pawn, which counts down with them.
 * - A text between curly quotes is one between straight ones.
 * - In a text the same is meant, and a quote is written with a backslash in front of it, so that it does not end the text.
 *   What is written as an escape is meant, and stays.
 * - Comments stay as they are, but for the ends of their lines.
 */

/**
 * @description
 * Whatever is not an ordinary character of ASCII, a tab or the end of a line
 */
const UNUSUAL = /[^\t\n\r\x20-\x7E]/;

/**
 * @description
 * A tab that may stand in a text, where a space is meant
 */
const TAB_IN_TEXT = /"[^"\n\r]*\t/;

/**
 * @description
 * Tell the pieces of code apart: a comment, a text between straight quotes, a text one of whose quotes is a curly one, a text that ends with
 * its line, a character of Pawn between single quotes, which can be a quote, and what stands between those
 *
 * @param escape - What a backslash in a text takes with it, as a pattern
 * @param open - How far a comment goes that nothing closes, as a pattern
 * @returns The pattern of a piece
 */
function createPieces(escape: string, open: string): RegExp {
  return new RegExp([
    "//.*",
    "/\\*[^]*?\\*/",
    `/\\*${open}`,
    `"(?:${escape}|[^"\\\\\\n\\r])*"`,
    `["${DOUBLE_QUOTES}](?:${escape}|[^"${DOUBLE_QUOTES}\\\\\\n\\r])*["${DOUBLE_QUOTES}]`,
    `"(?:${escape}|[^"\\\\\\n\\r])*`,
    "'(?:\\\\[^'\\n\\r]+|[^'\\\\\\n\\r])'",
    `[^"'/${DOUBLE_QUOTES}]+`,
    "[^]",
  ].join("|"), "g");
}

/**
 * @description
 * The pieces of the text of a document, whose texts end with their line, and so does a comment that is left open
 */
const SHEET_PIECES = createPieces("\\\\.", ".*");

/**
 * @description
 * The pieces of a script, where a backslash joins two lines and a comment that is left open takes all the rest
 */
const SCRIPT_PIECES = createPieces("\\\\(?:\\r\\n|[^])", "[^]*");

/**
 * @description
 * What stands outside of texts and comments only in code that went through a page, a chat or a word processor, which changed its texts as well.
 * Pawn takes none of it there, so a script that compiles has none.
 */
const TYPESET = new RegExp(`[${ODD_SPACES.join("")}${DOUBLE_QUOTES}${SINGLE_QUOTES}\u2013\u2014\u2026]`);

/**
 * @description
 * What Windows has at the bytes from 128 to 159, where a script has the capital letters of the game that have an accent, and some small ones
 */
const WINDOWS_CHARACTERS = new TextDecoder("windows-1252").decode(Uint8Array.from({ length: 32 }, (_, index) => 0x80 + index));

/**
 * @description
 * Check if a character of a script is one byte of its file, which is what a text of it can hold
 *
 * @param character - The character
 * @returns True if it is, false for one no code page of Windows that is read as this one has
 */
export function isByte(character: string): boolean {
  return character <= "\u00FF" || WINDOWS_CHARACTERS.includes(character);
}

/**
 * @description
 * Check if a piece of code is a text, of either kind of quotes
 *
 * @param piece - The piece
 * @returns True if it is, false for code and comments
 */
function isText(piece: string): boolean {
  return piece.startsWith("\"") || DOUBLE_QUOTES.includes(piece.charAt(0));
}

/**
 * @description
 * Tell what is meant by code that stands outside of texts, whose tabs indent it
 *
 * @param code - The code
 * @returns The code that is meant
 */
function toPlainOutside(code: string): string {
  return code.split("\t").map(toPlainText).join("\t");
}

/**
 * @description
 * Tell what is meant by what stands between the quotes of a text
 *
 * @param inside - What stands there, with its escapes
 * @param toPlain - Tells what is meant by a character of it
 * @returns What is meant, in which a quote that came in as a curly one does not end the text
 */
function toPlainInside(inside: string, toPlain: (character: string) => string): string {
  return inside.replace(/\\[\s\S]|[^\\]+/g, (part) => {
    return part.startsWith("\\")
      ? part
      : part.normalize("NFC").replace(/[^\n\r\x20-\x7E]/g, (character) => {
          const plain = toPlain(character).replace("\n", " ");

          return plain !== character && (plain === "\"" || plain === "\\") ? `\\${plain}` : plain;
        });
  });
}

/**
 * @description
 * Tell what is meant by a text of some code
 *
 * @param text - The text, with its quotes. One that is not closed has the first one alone.
 * @param toPlain - Tells what is meant by a character of it
 * @returns The text that is meant, between straight quotes
 */
function toPlainQuoted(text: string, toPlain: (character: string) => string): string {
  const isClosed = text.length > 1 && isText(text.slice(-1)) && !/[^\\](?:\\\\)*\\.$/s.test(text);

  return `"${toPlainInside(text.slice(1, isClosed ? -1 : undefined), toPlain)}${isClosed ? "\"" : ""}`;
}

/**
 * @description
 * Tell what is meant by the text of a document, or by a part of it, and by JSON, which has the same texts
 *
 * @param source - The text, as it was pasted or read
 * @param isInText - Whether it goes on in a text whose first quote stands before it, which it is not unless given
 * @returns The text that is meant
 */
export function toPlainSheet(source: string, isInText: boolean = false): string {
  if (!UNUSUAL.test(source) && !TAB_IN_TEXT.test(isInText ? `"${source}` : source)) {
    return source;
  }

  // What is left of that text ends at a straight quote alone: a curly one is part of what it says.
  const [rest = ""] = isInText ? /^(?:\\.|[^"\\\n\r])*/.exec(source) ?? [] : [];
  const [quote = ""] = isInText ? /^"/.exec(source.slice(rest.length)) ?? [] : [];

  const plain = source.slice(rest.length + quote.length).replace(SHEET_PIECES, (piece) => {
    if (isText(piece)) {
      return toPlainQuoted(piece, toPlainCharacter);
    }

    return piece.startsWith("//") || piece.startsWith("/*") ? piece : toPlainOutside(toMinus(piece));
  });

  return `${toPlainInside(rest, toPlainCharacter)}${quote}${plain}`;
}

/**
 * @description
 * Tell what is meant by a Pawn script, or by a part of one. A script keeps the letters of the game as bytes, which an editor of Windows shows
 * as whatever Windows has at them: a curly quote, a long dash and the space that does not break are letters with an accent then.
 * So the texts of a script keep whatever Windows has a byte for. Only where the code around them shows that a page or a chat changed it all
 * is such a character what it looks like. What Windows has no byte for never reaches the game, and is what it looks like in any case.
 *
 * @param source - The script, as it was pasted or read
 * @returns The script that is meant
 */
export function toPlainScript(source: string): string {
  if (!UNUSUAL.test(source)) {
    return source;
  }

  const pieces = source.match(SCRIPT_PIECES) ?? [];
  const isCode = (piece: string): boolean => !piece.startsWith("//") && !piece.startsWith("/*");
  const isTypeset = pieces.some(piece => isCode(piece) && TYPESET.test(isText(piece) ? `${piece.charAt(0)}${piece.slice(-1)}` : piece));
  const toPlainByte = (character: string): string => isByte(character) ? character : toPlainCharacter(character);

  return pieces.map((piece) => {
    if (isText(piece)) {
      return toPlainQuoted(piece, isTypeset ? toPlainCharacter : toPlainByte);
    }

    return isCode(piece) ? toPlainOutside(piece) : piece;
  }).join("");
}
