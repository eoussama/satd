import type { ISpoken, THelpKey, THelpTexts, TLanguage, TTextKey, TTextValues } from "../types/language.type.ts";

import { invariant } from "@eoussama/core";
import { DEFAULT_LANGUAGE, LANGUAGES } from "../consts/language.const.ts";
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

/**
 * @description
 * What the help says in the language that is spoken, which is nothing until it was loaded
 */
let helped: Partial<THelpTexts> = {};

/**
 * @description
 * Give what the help says in the language that is spoken
 *
 * @param texts - Everything it says
 */
export function speakHelp(texts: THelpTexts): void {
  helped = texts;
}

/**
 * @description
 * Say something of the help in the language that is spoken. It is loaded by itself, and has to be by then.
 *
 * @param key - What the text goes by in the files of the help
 * @param values - What is put into its gaps
 * @returns The text, with what stands in it for a button and for a shortcut as it is written
 */
export function tHelp(key: THelpKey, values: TTextValues = NO_VALUES): string {
  const text = helped[key];

  invariant(text !== undefined, `The help has no text for ${key}`);

  return format(text, values, getLanguage());
}

/**
 * @description
 * Tell whether the language that is spoken runs from the right to the left
 *
 * @returns True if it does, false otherwise
 */
function isToLeft(): boolean {
  return LANGUAGES.find(({ id }) => id === getLanguage())?.direction === "rtl";
}

/**
 * @description
 * Keep the parts of something in the order they are written in, as those of a size, whatever way the language that is spoken runs.
 * Numbers with a mark between them would change places in a text that runs to the left.
 *
 * @param text - What is to be kept in order, such as "640 × 448"
 * @returns The same to read, with marks around it that do not show where the language runs to the left
 */
export function inOrder(text: string): string {
  return isToLeft() ? `\u2066${text}\u2069` : text;
}

/**
 * @description
 * Keep what stands in a text from mixing with what stands around it, where the language runs to the left: a name can run to the right
 *
 * @param text - What stands in the text
 * @returns The same to read, with marks around it that do not show where the language runs to the left
 */
export function isolate(text: string): string {
  return isToLeft() ? `\u2068${text}\u2069` : text;
}
