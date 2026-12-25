import type { TNullable } from "@eoussama/core";

import type { ICheckedText } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { encodeText, TILDE_BYTE } from "@satd/fonts";
import { MAX_KEY_TOKEN_TEXT_LENGTH, MAX_TEXT_LENGTH, MAX_TILDE_CODE_LENGTH } from "@satd/model";

import { LONG_KEY_TEXT, UNMATCHED_TILDE_TEXT } from "../consts/index.ts";



/**
 * @description
 * The byte the client finds where a text ends
 */
const END_OF_TEXT = 0;

/**
 * @description
 * The two bytes that make a token a key token for the client: a small k and a capital K
 */
const KEY_LETTERS: ReadonlyArray<number> = [107, 75];

/**
 * @description
 * Check a text the way the client does when a TextDraw is shown or its text is set, and give what it keeps of it.
 * It does not take a text of 800 bytes or more. It pairs the tildes from the start of the text, and puts an error
 * message in place of a text that leaves one open or holds more than 23 bytes between two of them.
 * It puts another in place of a text that has a token starting with k or K and is longer than 255 bytes.
 * The messages are drawn like any text. The client does not know which tokens exist: ~zz~ passes.
 * See "What the client does to a text" in docs/rendering/limits.md.
 *
 * @param bytes - The bytes of the text, as the client receives them
 * @returns The bytes the client keeps, and whether it found a key token among them
 */
export function checkText(bytes: ReadonlyArray<number>): ICheckedText {
  let opening: TNullable<number> = null;
  let isPaired = true;
  let hasKeyToken = false;

  if (bytes.length > MAX_TEXT_LENGTH) {
    return { bytes: [], hasKeyToken: false };
  }

  bytes.forEach((byte, place) => {
    if (byte !== TILDE_BYTE) {
      return;
    }

    if (isNil(opening)) {
      opening = place;
      hasKeyToken ||= KEY_LETTERS.includes(bytes[place + 1] ?? END_OF_TEXT);
    }
    else {
      isPaired &&= place - opening - 1 <= MAX_TILDE_CODE_LENGTH;
      opening = null;
    }
  });

  if (!isPaired || isDefined(opening)) {
    return { bytes: encodeText(UNMATCHED_TILDE_TEXT).bytes, hasKeyToken: false };
  }

  if (hasKeyToken && bytes.length > MAX_KEY_TOKEN_TEXT_LENGTH) {
    return { bytes: encodeText(LONG_KEY_TEXT).bytes, hasKeyToken: false };
  }

  return { bytes, hasKeyToken };
}
