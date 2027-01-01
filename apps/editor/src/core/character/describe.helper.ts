import type { TNullable } from "@eoussama/core";

import { encodeText } from "@satd/fonts";
import { NEAREST_CHARACTERS, ODD_SPACES } from "../consts/character.const.ts";
import { isByte } from "./code.helper.ts";
import { toPlainCharacter } from "./plain.helper.ts";



/*
 * How a character is called where something is said of it, so that whoever reads it can find it.
 * One that shows is written as it is. One that does not is called what it does, with its number for whoever looks it up.
 */

/**
 * @description
 * How many characters are told one by one. More of them say no more, such as every letter of a word of Russian.
 */
const MOST_TOLD = 4;

/**
 * @description
 * What does not show, or shows as a space and is none. A tab and the end of a line are none of it: code that is quoted has them.
 */
const HIDDEN = /(?![\t\n\r])[\p{Cc}\p{Cf}\p{Cn}\p{Cs}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/u;

/**
 * @description
 * Each character of a text that does not show
 */
const EACH_HIDDEN = new RegExp(HIDDEN, "gu");

/**
 * @description
 * Check if a character does not show, or shows as a space and is none
 *
 * @param character - The character
 * @returns True if nobody can tell what it is by looking, false otherwise
 */
function isHidden(character: string): boolean {
  return HIDDEN.test(character);
}

/**
 * @description
 * Write the number a character is known by
 *
 * @param character - The character
 * @returns The number, such as U+00A0
 */
function toNumber(character: string): string {
  return `U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`;
}

/**
 * @description
 * Write a character so that somebody who reads it can tell what it is
 *
 * @param character - The character
 * @returns The character, or its number, such as U+00A0, where it does not show
 */
export function showCharacter(character: string): string {
  return isHidden(character) ? toNumber(character) : character;
}

/**
 * @description
 * List some things the way a sentence does
 *
 * @param things - The things, at least one
 * @returns The list, such as "a, b and c", or "a, b, c, d and 3 more" where there are many
 */
export function listThings(things: ReadonlyArray<string>): string {
  if (things.length > MOST_TOLD + 1) {
    return `${things.slice(0, MOST_TOLD).join(", ")} and ${things.length - MOST_TOLD} more`;
  }

  return things.length === 1 ? things.join("") : `${things.slice(0, -1).join(", ")} and ${things.at(-1)}`;
}

/**
 * @description
 * Find what comes nearest to a character the game does not have, among what it has
 *
 * @param character - The character
 * @returns What to type in its place, or null when there is nothing like it
 */
export function findNearest(character: string): TNullable<string> {
  const known = NEAREST_CHARACTERS[character] ?? toPlainCharacter(character);
  const nearest = known === character ? character.normalize("NFKD").replace(/\p{M}/gu, "") : known;

  return nearest !== character && nearest.trim() !== "" && encodeText(nearest).unencodable.length === 0 ? nearest : null;
}

/**
 * @description
 * Say of the characters of a text that the game has none for, which are left out of what is drawn and written, what they are
 * and what to do about them: type what comes nearest, a plain space, or nothing
 *
 * @param text - The text
 * @returns What to say, or null when the game has all of it
 */
export function describeUnknown(text: string): TNullable<string> {
  const unknown = [...new Set(encodeText(text).unencodable.map(({ character }) => character))];
  const hidden = unknown.filter(isHidden);
  const shown = unknown.filter(character => !isHidden(character));
  const nearest = shown.map(findNearest);
  const said: Array<string> = [];

  if (shown.length > 0) {
    said.push(`The game has no ${listThings(shown)}, which ${shown.length === 1 ? "is" : "are"} left out.`);
  }

  if (shown.length > 0 && shown.length <= MOST_TOLD + 1 && nearest.every(character => character !== null)) {
    said.push(shown.length === 1 ? `The nearest it has is ${nearest.join("")}.` : `The nearest it has are ${listThings(nearest)}.`);
  }
  else if (shown.length > 0 && nearest.every(character => character === null)) {
    said.push("There is nothing like that in its fonts.");
  }

  for (const character of hidden) {
    said.push(ODD_SPACES.includes(character)
      ? `There is a space in it that is no plain one (${toNumber(character)}), which is left out. Type a space in its place.`
      : `There is a character in it that does not show (${toNumber(character)}), which is left out. Delete it, or type the text anew.`);
  }

  return said.length === 0 ? null : said.join(" ");
}

/**
 * @description
 * Say of a text of a script which of its characters are no byte of any file a compiler takes, and what to do about it
 *
 * @param text - The text, as the script has it
 * @returns What to say, or null when every character of it is a byte
 */
export function describeUnwritten(text: string): TNullable<string> {
  const unwritten = [...new Set(text)].filter(character => !isByte(character));

  return unwritten.length === 0
    ? null
    : `A script has no byte for ${listThings(unwritten)}. Open a file of it that is saved in the code page of its language, such as Windows-1251. Until then the text is kept as written.`;
}

/**
 * @description
 * Have a message that quotes something show what does not show in it: each such character as its number between brackets,
 * with what it is and what to do about it at the end
 *
 * @param message - The message
 * @returns The message, which is the same one when all of it shows
 */
export function showHidden(message: string): string {
  const hidden = [...new Set(message.match(EACH_HIDDEN))];

  if (hidden.length === 0) {
    return message;
  }

  const advice = hidden.map(character => ODD_SPACES.includes(character)
    ? `${toNumber(character)} looks like a space and is none: type a space in its place.`
    : `${toNumber(character)} does not show: delete it.`);

  return `${message.replace(EACH_HIDDEN, character => `[${toNumber(character)}]`)} ${advice.join(" ")}`;
}
