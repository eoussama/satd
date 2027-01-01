import { getLanguage } from "./text.helper.ts";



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
