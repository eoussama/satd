import type { TLanguage } from "../types/language.type.ts";

import { getLanguage, isolate } from "./text.helper.ts";



/**
 * @description
 * List words the way a sentence of the language that is spoken does: "a", "a and b", "a, b and c"
 *
 * @param words - The words, at least one
 * @param link - Whether all of them are meant or one of them is
 * @returns The words as one
 */
export function listWords(words: Iterable<string>, link: "and" | "or" = "and"): string {
  const language = getLanguage();

  // The English of Britain has no comma before the last, as everything else here is written.
  return new Intl.ListFormat(language === "en" ? "en-GB" : language, { style: "long", type: link === "and" ? "conjunction" : "disjunction" }).format(words);
}

/**
 * @description
 * What stands between two things that are told one behind the other, where it is another mark than that of most languages
 */
const COMMAS: Partial<Record<TLanguage, string>> = { "ar": "، ", "fa": "، ", "zh-CN": "，" };

/**
 * @description
 * Tell things one behind the other, with the comma of the language that is spoken between them: "Card, 3 TextDraws, locked".
 * Each keeps to itself, so that a name of Latin letters does not pull the next one over to its other side in a language that runs to the left.
 *
 * @param parts - The things, in order. What is empty is left out.
 * @returns Them as one text
 */
export function joinParts(parts: Iterable<string>): string {
  return [...parts].filter(part => part !== "").map(isolate).join(COMMAS[getLanguage()] ?? ", ");
}
