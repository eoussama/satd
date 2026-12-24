import type { TNullable } from "@eoussama/core";

import type { IDecodedText, IEncodedText } from "../types/index.ts";

import { ACCENTS, FIRST_ACCENT_BYTE, REPLACEMENT_BYTE } from "../consts/index.ts";



/**
 * @description
 * Find the byte the game draws a character from.
 * A character from the space to the tilde is its own ASCII number, and an accented letter of the game's
 * fonts is where the game has it, from 128 to 175.
 *
 * @param character - The character to find the byte of
 * @returns The byte, or null if the game has none for the character
 */
export function toGameByte(character: string): TNullable<number> {
  const code = character.codePointAt(0) ?? 0;
  const accent = [...character].length === 1 ? ACCENTS.indexOf(character) : -1;

  if (character.length === 1 && code >= 0x20 && code <= 0x7E) {
    return code;
  }

  return accent === -1 ? null : FIRST_ACCENT_BYTE + accent;
}

/**
 * @description
 * Find the character a byte of the game's text stands for
 *
 * @param byte - The byte to find the character of
 * @returns The character, or null if the byte stands for none: a control byte, 127, or a byte above 175
 */
export function toGameCharacter(byte: number): TNullable<string> {
  if (Number.isInteger(byte) && byte >= 0x20 && byte <= 0x7E) {
    return String.fromCharCode(byte);
  }

  return ACCENTS[byte - FIRST_ACCENT_BYTE] ?? null;
}

/**
 * @description
 * Turn a text into the bytes the game draws it from, one for each character.
 * A character the game has no byte for becomes a question mark, and is told apart in what comes back.
 *
 * @param text - The text to turn into bytes
 * @returns The bytes, and the characters that have none
 */
export function encodeText(text: string): IEncodedText {
  const rejected = new Set<string>();
  const bytes = Array.from(text, (character) => {
    const byte = toGameByte(character);

    if (byte === null) {
      rejected.add(character);
    }

    return byte ?? REPLACEMENT_BYTE;
  });

  return { bytes, rejected: [...rejected] };
}

/**
 * @description
 * Turn bytes of the game's text into the characters they stand for, one for each byte.
 * A byte that stands for no character becomes a question mark, and is told apart in what comes back.
 *
 * @param bytes - The bytes to turn into text
 * @returns The text, and the bytes that stand for no character
 */
export function decodeText(bytes: ReadonlyArray<number>): IDecodedText {
  const rejected = new Set<number>();
  const characters = bytes.map((byte) => {
    const character = toGameCharacter(byte);

    if (character === null) {
      rejected.add(byte);
    }

    return character ?? String.fromCharCode(REPLACEMENT_BYTE);
  });

  return { text: characters.join(""), rejected: [...rejected] };
}
