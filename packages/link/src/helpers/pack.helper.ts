import { deflateSync, Inflate } from "fflate";

import { LINK_TEXT_MAX_LENGTH } from "../consts/index.ts";
import { WORDS } from "../consts/words.const.ts";
import { ELinkProblem } from "../enums/index.ts";
import { LinkError } from "../errors/index.ts";



/**
 * @description
 * How many bytes at the start of what is packed tell whether the text came out of it as it went in
 */
const MARK_LENGTH = 3;

/**
 * @description
 * How many bytes are unpacked in one go. What comes of them is counted before the next are, so that no link makes more of itself than a screen can be.
 */
const STRETCH = 512;

/**
 * @description
 * The words every screen is written with, as bytes: what is packed points back into them
 */
const dictionary = new TextEncoder().encode(WORDS);

/**
 * @description
 * Work out the mark of a text, which is another one as soon as a character of the text is (FNV-1a, of which three bytes are kept)
 *
 * @param bytes - The text, as bytes
 * @returns The mark
 */
function createMark(bytes: Uint8Array): Uint8Array {
  let hash = 0x811C9DC5;

  for (const byte of bytes) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }

  return Uint8Array.of(hash, hash >>> 8, (hash >>> 16) ^ (hash >>> 24));
}

/**
 * @description
 * Join stretches of bytes
 *
 * @param stretches - The stretches
 * @returns All of them, one after the other
 */
export function joinBytes(stretches: ReadonlyArray<Uint8Array>): Uint8Array<ArrayBuffer> {
  const joined = new Uint8Array(stretches.reduce((sum, { length }) => sum + length, 0));
  let at = 0;

  for (const stretch of stretches) {
    joined.set(stretch, at);
    at += stretch.length;
  }

  return joined;
}

/**
 * @description
 * Pack a text as small as it gets
 *
 * @param text - The text
 * @returns What it is packed into
 */
export function packText(text: string): Uint8Array<ArrayBuffer> {
  const bytes = new TextEncoder().encode(text);

  return joinBytes([createMark(bytes), deflateSync(bytes, { level: 9, mem: 9, dictionary })]);
}

/**
 * @description
 * Unpack a text. What it is packed in is not trusted.
 *
 * @param packed - What it is packed into
 * @returns The text
 * @throws {LinkError} When it is damaged, or holds more than a screen can
 */
export function unpackText(packed: Uint8Array): string {
  const stretches: Array<Uint8Array> = [];
  let length = 0;
  let isWhole = false;
  const inflate = new Inflate({ dictionary }, (stretch, isLast) => {
    stretches.push(stretch);
    length += stretch.length;
    isWhole ||= isLast;
  });

  try {
    for (let start = MARK_LENGTH; start < packed.length; start += STRETCH) {
      inflate.push(packed.subarray(start, start + STRETCH), start + STRETCH >= packed.length);

      if (length > LINK_TEXT_MAX_LENGTH) {
        break;
      }
    }
  }
  catch (cause) {
    throw new LinkError(ELinkProblem.DAMAGED, { cause });
  }

  if (length > LINK_TEXT_MAX_LENGTH) {
    throw new LinkError(ELinkProblem.TOO_LARGE);
  }

  const bytes = joinBytes(stretches);

  if (!isWhole || createMark(bytes).some((byte, index) => byte !== packed[index])) {
    throw new LinkError(ELinkProblem.DAMAGED);
  }

  return new TextDecoder().decode(bytes);
}
