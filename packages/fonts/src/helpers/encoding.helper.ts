import type { TNullable } from "@eoussama/core";

import type { IEncodedText, IUnencodable } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import {
  ACCENTED_CHARACTERS,
  BYTE_STAND_IN_BASE,
  FIRST_ACCENTED_BYTE,
  INVERTED_EXCLAMATION,
  INVERTED_EXCLAMATION_BYTE,
} from "../consts/index.ts";



/**
 * @description
 * The byte that ends a text, which no character of a text can have
 */
const END_OF_TEXT = 0;

/**
 * @description
 * The first byte that stands for no character, right after the accented ones
 */
const FIRST_STAND_IN_BYTE = FIRST_ACCENTED_BYTE + ACCENTED_CHARACTERS.length;

/**
 * @description
 * The last byte
 */
const LAST_BYTE = 255;

/**
 * @description
 * Find the byte the game's set has for a character
 *
 * @param character - The character, as one or two UTF-16 code units
 * @returns The byte, or null if the set has none for the character
 */
function toByte(character: string): TNullable<number> {
  const code = character.charCodeAt(0);

  if (code > END_OF_TEXT && code < FIRST_ACCENTED_BYTE) {
    return code;
  }

  if (character === INVERTED_EXCLAMATION) {
    return INVERTED_EXCLAMATION_BYTE;
  }

  if (code >= BYTE_STAND_IN_BASE + FIRST_STAND_IN_BYTE && code <= BYTE_STAND_IN_BASE + LAST_BYTE) {
    return code - BYTE_STAND_IN_BASE;
  }

  const place = ACCENTED_CHARACTERS.indexOf(character);

  return place === -1 ? null : FIRST_ACCENTED_BYTE + place;
}

/**
 * @description
 * Find the character that a byte is written as in a text
 *
 * @param byte - The byte, from 1 to 255
 * @returns The character, which is always one UTF-16 code unit
 */
function toCharacter(byte: number): string {
  if (byte < FIRST_ACCENTED_BYTE) {
    return String.fromCharCode(byte);
  }

  if (byte < FIRST_STAND_IN_BYTE) {
    return ACCENTED_CHARACTERS.charAt(byte - FIRST_ACCENTED_BYTE);
  }

  return String.fromCharCode(BYTE_STAND_IN_BASE + byte);
}

/**
 * @description
 * Turn a text into the bytes the game receives, in its own 8-bit set, which is neither Unicode nor Windows-1252.
 * A character up to U+007F keeps its number: the ASCII characters, and the control characters, which the game draws
 * no better than any other byte. The accented letters go to the bytes from 128 to 175, the inverted exclamation mark
 * to the byte of the caret, which draws it, and a stand-in for a byte from 176 up to that byte.
 * Every other character has no byte: it is left out, and told with its place. So is the character U+0000,
 * since a zero byte ends a text. Accents are not put together here: a letter followed by a combining accent
 * is a letter and a character with no byte.
 * The acute accent and the masculine ordinal have none either, though the game's own table of characters gives
 * each one: the stock sheets draw neither sign from it.
 * Which bytes a font then draws something for is for the font to say.
 *
 * @param text - The text to turn into bytes
 * @returns The bytes, and the characters that have none
 */
export function encodeText(text: string): IEncodedText {
  const bytes: Array<number> = [];
  const unencodable: Array<IUnencodable> = [];
  let index = 0;

  for (const character of text) {
    const byte = toByte(character);

    if (isDefined(byte)) {
      bytes.push(byte);
    }
    else {
      unencodable.push({ index, character });
    }

    index += character.length;
  }

  return { bytes, unencodable };
}

/**
 * @description
 * Turn the bytes of a text back into a text, one character of one UTF-16 code unit for each byte.
 * The text ends at the first zero byte, as it does for the game. A byte from 1 to 127 is the character of that number,
 * a byte from 128 to 175 its accented character, and a byte from 176 up, which stands for no character,
 * its stand-in in the private use area. Encoding the text gives the same bytes back.
 * The byte of the caret comes back as a caret, though it draws an inverted exclamation mark: it is what a script
 * writes the byte as. Bytes 176 and 177 come back as stand-ins, not as the inverted exclamation mark and the acute
 * accent the game's own table of characters has there, since no font draws those signs from them.
 *
 * @param bytes - The bytes of the text, of each of which the low 8 bits count
 * @returns The text
 */
export function decodeText(bytes: ArrayLike<number>): string {
  const values = Array.from(bytes, byte => byte & LAST_BYTE);
  const end = values.indexOf(END_OF_TEXT);

  return (end === -1 ? values : values.slice(0, end)).map(toCharacter).join("");
}

/**
 * @description
 * Count the bytes of a text as the game receives it, which is what its limits on a text are counted in.
 * A character that has no byte is not counted, since it cannot be sent.
 * A text made only of characters of the game's set has as many bytes as it has UTF-16 code units.
 *
 * @param text - The text to measure
 * @returns The number of bytes of the text
 */
export function getByteLength(text: string): number {
  return encodeText(text).bytes.length;
}
