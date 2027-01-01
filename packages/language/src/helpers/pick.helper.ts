import type { TLanguage } from "../types/language.type.ts";

import { DEFAULT_LANGUAGE, LANGUAGES } from "../consts/language.const.ts";



/**
 * @description
 * The languages that go by another tag than the one of the file that is nearest to them: Chinese of whatever place, and what is spoken as Serbian is
 */
const NEAREST: Readonly<Record<string, TLanguage>> = { zh: "zh-CN", pt: "pt-BR", sr: "sr-Latn", sh: "sr-Latn", hr: "bs", cnr: "sr-Latn", mo: "ro", in: "id" };

/**
 * @description
 * Tell whether something is the tag of a language the editor speaks
 *
 * @param value - What is asked about, which is not trusted
 * @returns True if it is, false otherwise
 */
export function isLanguage(value: unknown): value is TLanguage {
  return LANGUAGES.some(({ id }) => id === value);
}

/**
 * @description
 * Pick the language for somebody by what they read, as their browser tells it: the first of it the editor speaks
 *
 * @param wanted - The tags of the languages they read, the one they like best first
 * @returns The language, which is English where the editor speaks none of them
 */
export function pickLanguage(wanted: ReadonlyArray<string>): TLanguage {
  for (const tag of wanted) {
    const [stem = ""] = tag.toLowerCase().split("-");
    const found = LANGUAGES.find(({ id }) => id.toLowerCase() === tag.toLowerCase())?.id ?? NEAREST[stem] ?? LANGUAGES.find(({ id }) => id === stem)?.id;

    if (found !== undefined) {
      return found;
    }
  }

  return DEFAULT_LANGUAGE;
}
