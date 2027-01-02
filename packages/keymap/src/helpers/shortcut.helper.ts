import type { TResult } from "@eoussama/core";

import type { TNamedKey, TPlatform } from "../enums/index.ts";
import type { IShortcut } from "../types/index.ts";

import { inOrder, t } from "@satd/language";
import { ENamedKey, EPlatform } from "../enums/index.ts";
import { isKey, isNamedKey, isSymbolKey } from "./key.helper.ts";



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
 * How a platform writes a shortcut for people
 */
interface IWriting {

  /**
   * @description
   * The modifiers in the order the platform writes them, each with what it writes for it
   */
  readonly modifiers: ReadonlyArray<readonly [modifier: TModifier, text: string]>;

  /**
   * @description
   * What the platform writes between the parts of a shortcut
   */
  readonly separator: string;

  /**
   * @description
   * What the platform writes for each of the named keys
   */
  readonly keys: Readonly<Record<TNamedKey, string>>;
}

/**
 * @description
 * How each kind of platform writes a shortcut for people.
 * Apple's write the symbols printed on their keyboards, in the order their menus do.
 */
const WRITINGS: Readonly<Record<TPlatform, IWriting>> = {
  [EPlatform.APPLE]: {
    modifiers: [["alt", "⌥"], ["shift", "⇧"], ["mod", "⌘"]],
    separator: "",
    keys: {
      [ENamedKey.SPACE]: "Space",
      [ENamedKey.ENTER]: "↩",
      [ENamedKey.ESCAPE]: "⎋",
      [ENamedKey.BACKSPACE]: "⌫",
      [ENamedKey.DELETE]: "⌦",
      [ENamedKey.TAB]: "⇥",
      [ENamedKey.ARROW_UP]: "↑",
      [ENamedKey.ARROW_DOWN]: "↓",
      [ENamedKey.ARROW_LEFT]: "←",
      [ENamedKey.ARROW_RIGHT]: "→",
      [ENamedKey.HOME]: "↖",
      [ENamedKey.END]: "↘",
      [ENamedKey.PAGE_UP]: "⇞",
      [ENamedKey.PAGE_DOWN]: "⇟",
      [ENamedKey.PLUS]: "+",
    },
  },
  [EPlatform.OTHER]: {
    modifiers: [["mod", "Ctrl"], ["alt", "Alt"], ["shift", "Shift"]],
    separator: "+",
    keys: {
      [ENamedKey.SPACE]: "Space",
      [ENamedKey.ENTER]: "Enter",
      [ENamedKey.ESCAPE]: "Esc",
      [ENamedKey.BACKSPACE]: "Backspace",
      [ENamedKey.DELETE]: "Delete",
      [ENamedKey.TAB]: "Tab",
      [ENamedKey.ARROW_UP]: "↑",
      [ENamedKey.ARROW_DOWN]: "↓",
      [ENamedKey.ARROW_LEFT]: "←",
      [ENamedKey.ARROW_RIGHT]: "→",
      [ENamedKey.HOME]: "Home",
      [ENamedKey.END]: "End",
      [ENamedKey.PAGE_UP]: "Page Up",
      [ENamedKey.PAGE_DOWN]: "Page Down",
      [ENamedKey.PLUS]: "+",
    },
  },
};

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
  // Only the letters from A to Z change case: lower case for the whole text would make a k of the Kelvin sign.
  const parts = text.replace(/[A-Z]/g, letter => letter.toLowerCase()).split("+").map(part => part.trim());
  const modifiers = parts.filter(isModifier);
  const keys = parts.filter(part => !isModifier(part));
  const [key, ...others] = keys;
  const stranger = keys.find(part => !isKey(part));
  const twice = modifiers.find((modifier, index) => modifiers.indexOf(modifier) !== index);
  const refuse = (reason: string): TResult<Error, IShortcut> => [new Error(t("keymap.textIsNotAShortcutReason", { text, reason })), null];

  if (text.trim() === "") {
    return refuse(t("keymap.itIsEmpty"));
  }

  if (parts.includes("")) {
    return refuse(t("keymap.aHasNothingOnOneSideOf"));
  }

  if (stranger !== undefined) {
    return refuse(t("keymap.strangerIsNeitherAModifierNorA", { stranger }));
  }

  if (twice !== undefined) {
    return refuse(t("keymap.twiceIsWrittenTwice", { twice }));
  }

  if (key === undefined) {
    return refuse(t("keymap.itHasNoKey"));
  }

  if (others.length > 0) {
    return refuse(t("keymap.itHasMoreThanOneKey"));
  }

  if (modifiers.includes("shift") && isSymbolKey(key)) {
    return refuse(t("keymap.shiftIsPartOfWhatTypesA", { key }));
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

/**
 * @description
 * Write a shortcut for people, the way the platform it is shown on writes one.
 * Apple's platforms write symbols with nothing between them, the modifiers in the order Option, Shift, Command: ⌥⇧⌘Z.
 * The others write names joined by +, the modifiers in the order Ctrl, Alt, Shift: Ctrl+Alt+Shift+Z.
 * A letter or a function key is written in upper case, and a named key as the platform calls it.
 * The keys stand in that order where the language runs to the left as well, which would show ⌘K as K⌘.
 *
 * @param shortcut - The shortcut to write
 * @param platform - The kind of platform the shortcut is shown on
 * @returns The shortcut, as people read it there
 */
export function formatShortcut(shortcut: IShortcut, platform: TPlatform): string {
  const writing = WRITINGS[platform];
  const held = writing.modifiers.filter(([modifier]) => shortcut[modifier]).map(([, text]) => text);
  const key = isNamedKey(shortcut.key) ? writing.keys[shortcut.key] : shortcut.key.toUpperCase();

  return inOrder([...held, key].join(writing.separator));
}
