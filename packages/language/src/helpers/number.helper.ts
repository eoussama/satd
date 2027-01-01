import { getLanguage } from "./text.helper.ts";



/**
 * @description
 * Tell by which rules numbers, dates and ages are written: those of the language that is spoken, with the digits everything else in the editor has.
 * The game and its code know no others.
 *
 * @returns The tag to give what the browser writes them with
 */
export function getNumberRules(): string {
  const language = getLanguage();

  return language === "en" ? "en-US" : `${language}-u-nu-latn`;
}

/**
 * @description
 * Write a whole number, parted into thousands the way the language does
 *
 * @param count - The number
 * @returns The number, such as 20,000
 */
export function formatWhole(count: number): string {
  return new Intl.NumberFormat(getNumberRules()).format(count);
}
