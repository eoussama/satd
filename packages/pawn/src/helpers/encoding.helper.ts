import type { TNullable, TResult } from "@eoussama/core";

import { CP1252_SPECIALS, FIRST_CP1252_SPECIAL_BYTE } from "../consts/index.ts";
import { EncodingError } from "../errors/index.ts";



/**
 * @description
 * Find the byte Windows-1252 has a character at
 *
 * @param character - The character to find the byte of
 * @returns The byte, or null if Windows-1252 does not have the character
 */
export function toCp1252Byte(character: string): TNullable<number> {
  const code = character.codePointAt(0) ?? Number.NaN;
  const special = character.length === 1 ? CP1252_SPECIALS.indexOf(character) : -1;

  if (special !== -1) {
    return FIRST_CP1252_SPECIAL_BYTE + special;
  }

  return character.length === 1 && (code < 0x80 || (code >= 0xA0 && code <= 0xFF)) ? code : null;
}

/**
 * @description
 * Find the character Windows-1252 has at a byte
 *
 * @param byte - The byte to find the character of, a whole number from 0 to 255
 * @returns The character
 */
export function toCp1252Character(byte: number): string {
  return CP1252_SPECIALS[byte - FIRST_CP1252_SPECIAL_BYTE] ?? String.fromCharCode(byte);
}

/**
 * @description
 * Turn a text into the bytes of a Windows-1252 file, which is what the editors that save ANSI files write.
 * The compiler takes such a file byte for byte as long as it is not valid UTF-8, so a byte above 127 written
 * raw in a string reaches the game as it is.
 *
 * @param text - The text to turn into bytes, such as exported code
 * @returns The bytes, or an error that tells the first character Windows-1252 has no byte for
 */
export function encodeCp1252(text: string): TResult<EncodingError, Uint8Array> {
  const bytes = new Uint8Array(text.length);
  let index = 0;

  for (const character of text) {
    const byte = toCp1252Byte(character);

    if (byte === null) {
      return [new EncodingError(character, index), null];
    }

    bytes[index] = byte;
    index += 1;
  }

  return [null, bytes];
}
