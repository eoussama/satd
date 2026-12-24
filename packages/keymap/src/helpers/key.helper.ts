import type { TNamedKey } from "../enums/index.ts";

import { ENamedKey } from "../enums/index.ts";



/**
 * @description
 * The symbols a shortcut writes as themselves: those of ASCII but +, which has a name
 */
const SYMBOLS = "!\"#$%&'()*,-./:;<=>?@[\\]^_`{|}~";

/**
 * @description
 * Check if a key is one a shortcut calls by a name
 *
 * @param key - The key to check, as a shortcut holds it
 * @returns True if the key is a named key, false otherwise
 */
export function isNamedKey(key: string): key is TNamedKey {
  const names: ReadonlyArray<string> = Object.values(ENamedKey);

  return names.includes(key);
}

/**
 * @description
 * Check if a key is a symbol, plus among them.
 * Shift is part of what types a symbol, so a shortcut never holds it with one.
 *
 * @param key - The key to check, as a shortcut holds it
 * @returns True if the key is a symbol, false otherwise
 */
export function isSymbolKey(key: string): boolean {
  return key === ENamedKey.PLUS || (key.length === 1 && SYMBOLS.includes(key));
}

/**
 * @description
 * Check if a text is a key a shortcut can have, written the way a shortcut holds it:
 * a letter from a to z in lower case, a digit, f1 to f24, one of the named keys, or a symbol
 *
 * @param text - The text to check
 * @returns True if the text is a key, false otherwise
 */
export function isKey(text: string): boolean {
  return /^(?:[a-z\d]|f(?:[1-9]|1\d|2[0-4]))$/.test(text) || isNamedKey(text) || isSymbolKey(text);
}
