import type { TLanguage } from "@satd/language";

import { readFile } from "node:fs/promises";



/**
 * @description
 * Read what a language calls something
 *
 * @param language - The language
 * @param key - What its texts have it under
 * @returns A promise that settles with the text
 */
export async function readText(language: TLanguage, key: string): Promise<string> {
  const texts = JSON.parse(await readFile(new URL(`../../../../../packages/language/src/texts/${language}.json`, import.meta.url), "utf8")) as Record<string, string>;
  const text = texts[key];

  if (text === undefined) {
    throw new Error(`There is no text for ${key}`);
  }

  return text;
}
