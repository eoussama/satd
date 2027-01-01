import type { ISpoken, TLanguage, TTextKey, TTextValues } from "../types/language.type.ts";

import { invariant } from "@eoussama/core";
import { DEFAULT_LANGUAGE } from "../consts/language.const.ts";
import { format } from "./format.helper.ts";



/**
 * @description
 * No value for a text that has no gap
 */
const NO_VALUES: TTextValues = {};

/**
 * @description
 * The language that is spoken and everything that is said in it, which is nothing until it was given
 */
let spoken: Partial<ISpoken> = {};

/**
 * @description
 * Speak a language from now on. It has to be given before anything that says something is loaded: what is said once, such as the name of a command, is said then.
 *
 * @param next - The language, with everything that is said in it
 */
export function speak(next: ISpoken): void {
  spoken = next;
}

/**
 * @description
 * Get the language that is spoken with everything that is said in it, to have a worker speak it too
 *
 * @returns The language with its texts
 */
export function getSpoken(): ISpoken {
  const { language, texts } = spoken;

  invariant(language !== undefined && texts !== undefined, "No language is spoken yet");

  return { language, texts };
}

/**
 * @description
 * Tell which language is spoken
 *
 * @returns Its tag, which is also what numbers, dates and lists are written by
 */
export function getLanguage(): TLanguage {
  return spoken.language ?? DEFAULT_LANGUAGE;
}

/**
 * @description
 * Say something in the language that is spoken
 *
 * @param key - What the text goes by in the files of the languages
 * @param values - What is put into its gaps
 * @returns The text
 */
export function t(key: TTextKey, values: TTextValues = NO_VALUES): string {
  const text = spoken.texts?.[key];

  invariant(text !== undefined, `There is no text for ${key}`);

  return format(text, values, getLanguage());
}
