import type { TResult } from "@eoussama/core";

import type { IShortcut } from "../types/index.ts";

import { isKey, isSymbolKey } from "./key.helper.ts";



/**
 * @description
 * The modifiers a shortcut can hold, in the order its text writes them
 */
const MODIFIERS = ["mod", "alt", "shift"] as const;

/**
 * @description
 * One of the modifiers a shortcut can hold
 */
type TModifier = (typeof MODIFIERS)[number];

/**
 * @description
 * Check if a part of a shortcut's text is a modifier
 *
 * @param part - The part to check
 * @returns True if the part is a modifier, false otherwise
 */
function isModifier(part: string): part is TModifier {
  const modifiers: ReadonlyArray<string> = MODIFIERS;

  return modifiers.includes(part);
}

/**
 * @description
 * Check if two shortcuts are the same: the same key, with the same modifiers held
 *
 * @param first - A shortcut
 * @param second - Another shortcut
 * @returns True if a press that makes one makes the other, false otherwise
 */
export function isSameShortcut(first: IShortcut, second: IShortcut): boolean {
  return first.key === second.key
    && first.mod === second.mod
    && first.alt === second.alt
    && first.shift === second.shift;
}

/**
 * @description
 * Read a shortcut from text: its modifiers and its key joined by "+", as in "mod+shift+z", "alt+arrowup" or "?".
 * The modifiers are mod, alt and shift. Case, order and the spaces around a part do not matter.
 * Everything else does: a part that is neither a modifier nor a key, a modifier written twice,
 * no key or more than one, and shift with a symbol, which Shift is part of typing, are all refused.
 *
 * @param text - The text to read
 * @returns The shortcut, or an error that says why the text is not one
 */
export function parseShortcut(text: string): TResult<Error, IShortcut> {
  const parts = text.toLowerCase().split("+").map(part => part.trim());
  const modifiers = parts.filter(isModifier);
  const keys = parts.filter(part => !isModifier(part));
  const [key, ...others] = keys;
  const stranger = keys.find(part => !isKey(part));
  const twice = modifiers.find((modifier, index) => modifiers.indexOf(modifier) !== index);
  const refuse = (reason: string): TResult<Error, IShortcut> => [new Error(`"${text}" is not a shortcut: ${reason}`), null];

  if (text.trim() === "") {
    return refuse("it is empty");
  }

  if (parts.includes("")) {
    return refuse("a \"+\" has nothing on one side of it, and the plus key is written \"plus\"");
  }

  if (stranger !== undefined) {
    return refuse(`"${stranger}" is neither a modifier nor a key`);
  }

  if (twice !== undefined) {
    return refuse(`"${twice}" is written twice`);
  }

  if (key === undefined) {
    return refuse("it has no key");
  }

  if (others.length > 0) {
    return refuse("it has more than one key");
  }

  if (modifiers.includes("shift") && isSymbolKey(key)) {
    return refuse(`Shift is part of what types a symbol, so "shift" does not go with "${key}"`);
  }

  return [null, { mod: modifiers.includes("mod"), alt: modifiers.includes("alt"), shift: modifiers.includes("shift"), key }];
}

/**
 * @description
 * Write a shortcut as text, in the one form a shortcut has: in lower case and without spaces,
 * the modifiers it holds in the order mod, alt, shift, and then its key.
 * parseShortcut reads it back as the same shortcut.
 *
 * @param shortcut - The shortcut to write
 * @returns The text of the shortcut, such as "mod+shift+z"
 */
export function serializeShortcut(shortcut: IShortcut): string {
  return [...MODIFIERS.filter(modifier => shortcut[modifier]), shortcut.key].join("+");
}
