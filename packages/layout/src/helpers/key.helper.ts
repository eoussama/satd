import type { TNullable } from "@eoussama/core";
import type { TKeyAction } from "@satd/model";

import type { TKeyNames } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { encodeText, TILDE_BYTE } from "@satd/fonts";
import { EKeyAction } from "@satd/model";



/**
 * @description
 * The byte of the small k, the only letter the game looks for between the tildes of a key token
 */
const KEY_LETTER = 107;

/**
 * @description
 * How many bytes the game steps over when it finds a key token: the token's own three,
 * and one more it takes for the tilde that opens the name of the action, without looking at it
 */
const KEY_TOKEN_STEP = 4;

/**
 * @description
 * Check if the three bytes at a place of a text are a tilde, a small k and a tilde, which the game puts the name of a key in place of
 *
 * @param bytes - The bytes of the text
 * @param place - The place to look at
 * @returns True if a key token stands there, false otherwise
 */
export function isKeyToken(bytes: ReadonlyArray<number>, place: number): boolean {
  return bytes[place] === TILDE_BYTE && bytes[place + 1] === KEY_LETTER && bytes[place + 2] === TILDE_BYTE;
}

/**
 * @description
 * Find the action whose name stands at a place of a text and is closed by a tilde
 *
 * @param bytes - The bytes of the text
 * @param place - The place the name would start at
 * @returns The action, or null if what stands there is not the name of one
 */
function findAction(bytes: ReadonlyArray<number>, place: number): TNullable<TKeyAction> {
  const action = Object.values(EKeyAction).find((name) => {
    const letters = encodeText(name).bytes;

    return letters.every((letter, index) => bytes[place + index] === letter) && bytes[place + letters.length] === TILDE_BYTE;
  });

  return action ?? null;
}

/**
 * @description
 * Put the names of keys in place of the key tokens of a text, the way the game does.
 * It looks for a tilde, a small k and a tilde, wherever they stand, and steps over them and over the byte that follows.
 * If the name of an action it knows comes next, closed by a tilde, it puts the name of that action's key in its place.
 * If not, it has taken those four bytes out and leaves the rest: ~k~~JUMP~ becomes JUMP~, with a tilde that has no partner.
 * The game runs this on a text the client found a key token in, before it prints it,
 * and on its own copy of every piece of a text it measures.
 * See "Key names" in docs/rendering/tokens.md.
 *
 * @param bytes - The bytes of the text
 * @param names - The name of the key to show for each action
 * @param places - Where each byte of the text comes to lie, for whoever asks for it with a list, which is added to.
 * All of a key token lies where the name that takes its place starts.
 * @returns The bytes of the text with the names in place
 */
export function insertKeyNames(bytes: ReadonlyArray<number>, names: TKeyNames, places?: Array<number>): Array<number> {
  const result: Array<number> = [];
  let next = 0;
  let start = 0;

  bytes.forEach((byte, place) => {
    start = place < next ? start : result.length;
    places?.push(start);

    if (place < next) {
      return;
    }

    if (!isKeyToken(bytes, place)) {
      result.push(byte);

      return;
    }

    const action = findAction(bytes, place + KEY_TOKEN_STEP);

    next = place + KEY_TOKEN_STEP;

    if (isDefined(action)) {
      result.push(...encodeText(names[action] ?? "").bytes);
      next += action.length + 1;
    }
  });

  return result;
}
