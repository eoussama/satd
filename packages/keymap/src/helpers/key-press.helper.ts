import type { TNullable } from "@eoussama/core";

import type { TPlatform } from "../enums/index.ts";
import type { IKeyPress, IShortcut } from "../types/index.ts";

import { ENamedKey, EPlatform } from "../enums/index.ts";
import { isKey, isSymbolKey } from "./key.helper.ts";



/**
 * @description
 * What a shortcut calls the two characters it does not write as themselves
 */
const CHARACTER_NAMES: ReadonlyMap<string, string> = new Map([
  [" ", ENamedKey.SPACE],
  ["+", ENamedKey.PLUS],
]);

/**
 * @description
 * What a US keyboard types with each key that is neither a letter nor a digit, alone and then with Shift.
 * Each key is under what browsers call its place.
 */
const US_KEYBOARD: ReadonlyMap<string, string> = new Map([
  ["Space", "  "],
  ["Backquote", "`~"],
  ["Minus", "-_"],
  ["Equal", "=+"],
  ["BracketLeft", "[{"],
  ["BracketRight", "]}"],
  ["Backslash", "\\|"],
  ["Semicolon", ";:"],
  ["Quote", "'\""],
  ["Comma", ",<"],
  ["Period", ".>"],
  ["Slash", "/?"],
]);

/**
 * @description
 * What a browser calls a key it cannot tell anything of but its place:
 * one that only starts an accent, and one it does not know
 */
const UNTOLD_KEYS: ReadonlyArray<string> = ["Dead", "Unidentified"];

/**
 * @description
 * Check if what a browser says of a key is the name of the key, and not what the key types.
 * A name is a word of letters and digits that starts in upper case, such as "Enter", "Shift" or "F5", which no key types.
 *
 * @param value - The name of a key or what it types, as a browser gives it
 * @returns True if the value names the key, false if it is what the key types or tells nothing of the key
 */
function isName(value: string): boolean {
  return /^[A-Z][A-Za-z\d]+$/.test(value) && !UNTOLD_KEYS.includes(value);
}

/**
 * @description
 * Tell the key a shortcut has for what a browser says of a key: its name, or the character it types.
 * A browser's names are a shortcut's own in another case, and a character is itself,
 * but for a letter in upper case, a space and +.
 *
 * @param value - The name of a key or the character it types, as a browser gives it
 * @returns The key, or null if a shortcut has no such key
 */
function toKey(value: string): TNullable<string> {
  const key = CHARACTER_NAMES.get(value) ?? value.toLowerCase();

  return isKey(key) ? key : null;
}

/**
 * @description
 * Tell the key a US keyboard has in the place of the key pressed
 *
 * @param press - The key press
 * @returns The key, or null if the place is not that of a letter, of the space bar or of a symbol
 */
function readPlace(press: IKeyPress): TNullable<string> {
  const letter = /^Key([A-Z])$/.exec(press.code)?.[1];
  const typed = US_KEYBOARD.get(press.code)?.charAt(press.shiftKey ? 1 : 0);

  return toKey(letter ?? typed ?? "");
}

/**
 * @description
 * Tell the key a press is of, by the rules readShortcut gives
 *
 * @param press - The key press
 * @param option - Whether Option is held on an Apple keyboard
 * @returns The key, or null if a shortcut has no such key
 */
function readKey(press: IKeyPress, option: boolean): TNullable<string> {
  const told = toKey(press.key);
  const digit = /^Digit(\d)$/.exec(press.code)?.[1] ?? null;

  if (isName(press.key)) {
    return told;
  }

  if (option) {
    return digit ?? readPlace(press) ?? told;
  }

  if (told === ENamedKey.PLUS || told === "-" || told === "?") {
    return told;
  }

  return digit ?? told ?? readPlace(press);
}

/**
 * @description
 * Read the shortcut a key press makes, or nothing when it makes none.
 * What a key types depends on the layout in use, so a press is read by these rules, the first that fits deciding:
 *
 * - A press that holds the modifier a shortcut has no word for makes none: Control on Apple's platforms,
 *   the Windows key on the others.
 * - A key that types nothing is the key its name says: enter, escape, backspace, delete, tab, an arrow,
 *   home, end, page up, page down, f1 to f24. The numpad's enter and arrows are those keys.
 *   A key with any other name makes no shortcut, wherever it is on the keyboard: a modifier alone, a key that locks,
 *   Insert, a key an input method takes to compose with or to switch.
 * - On Apple's platforms Option changes what most keys type, z to Ω and / to ÷.
 *   With it held a key is what a US keyboard has in its place, and what it types only if that place has nothing.
 * - A key that types +, - or ? is the plus key, the - key or the ? key wherever the layout has it, the numpad included:
 *   zooming and asking for help go by what is printed on the key, even where that is a key of the row of digits.
 *   So "?" is whatever types it: Shift with / on a US keyboard, Shift with , on a French one, Shift with 7 on a Russian one.
 * - A key of the row of digits is its digit, whatever the layout types with it.
 *   So shift+1 is one press on a US keyboard, which types ! with it, and on a French one, which types 1.
 * - Any other key is what it types: a space, a letter from a to z in either case, a digit of the numpad, a symbol.
 *   So "/" is whatever types it: a key of its own on a US keyboard, Shift with : on a French one.
 * - A key that types none of those, as on a Russian, a Greek or an Arabic layout,
 *   is what a US keyboard has in its place: a letter, the space bar or a symbol.
 *   So is a key that only starts an accent, and one the browser knows nothing of but its place.
 * - Any other press makes no shortcut.
 *
 * Shift is held in the shortcut unless its key is a symbol, which Shift is part of typing.
 * AltGr cannot be told from the modifiers a browser reports it as, which on Windows are Control and Alt.
 * A symbol typed with it may be read as held with mod and alt, or as the digit of its key, so no shortcut should count on one.
 * Nor can the letter a layout has on a key be told while Option is held on Apple's platforms.
 * There alt with a letter is pressed on the key a US keyboard has the letter on,
 * which is another key for a, q, z, w and m on a French keyboard, and for y and z on a German one.
 * A layout without the letters from a to z may still type a symbol with a key a US keyboard has a letter on,
 * as an Arabic one types ~ with Shift and the key of z. The press is read as the symbol, so mod+shift+z has no press there.
 *
 * @param press - The key press, which a browser's keyboard event is
 * @param platform - The kind of platform the key is pressed on
 * @returns The shortcut, or null if the press makes none
 */
export function readShortcut(press: IKeyPress, platform: TPlatform): TNullable<IShortcut> {
  const apple = platform === EPlatform.APPLE;

  if (apple ? press.ctrlKey : press.metaKey) {
    return null;
  }

  const key = readKey(press, apple && press.altKey);

  if (key === null) {
    return null;
  }

  return {
    mod: apple ? press.metaKey : press.ctrlKey,
    alt: press.altKey,
    shift: press.shiftKey && !isSymbolKey(key),
    key,
  };
}
