import type { IKeyPress, TPlatform } from "@satd/keymap";

import { EPlatform } from "@satd/keymap";



/**
 * @description
 * A key press as a browser tells of it, with what tells of the other keys that are held
 */
export interface IToldPress extends IKeyPress {

  /**
   * @description
   * Tell whether AltGr is held. What stands in for a press may have none.
   *
   * @param key - What the browser calls the key
   * @returns True if it is, false otherwise
   */
  readonly getModifierState?: (key: "AltGraph") => boolean;
}

/**
 * @description
 * The signs many keyboards type with AltGr alone
 */
const ALTGR_SIGNS = "{}[]@#\\|~^`\u20AC";

/**
 * @description
 * The places of a US keyboard that type one of those signs without AltGr, so that Control and Alt held with it are meant
 */
const US_PLACES: Readonly<Record<string, string>> = { BracketLeft: "[{", BracketRight: "]}", Backslash: "\\|", Backquote: "`~", Digit2: "@", Digit3: "#", Digit6: "^" };

/**
 * @description
 * Check if a key press types something with AltGr: a sign or a letter that is not on the key by itself.
 * A browser on Windows can tell AltGr as Control and Alt held together. A letter of another language typed with the two is one
 * that AltGr types then, as the ones of Polish are, and so is a sign that is not on the key of a US keyboard.
 *
 * @param press - The key press
 * @returns True if it does, false otherwise
 */
function isTypedWithAltGr(press: IToldPress): boolean {
  const { altKey, code, ctrlKey, key } = press;

  if (/^[a-z\d]$/i.test(key) || (key !== "Dead" && Array.from(key).length !== 1)) {
    return false;
  }

  if (press.getModifierState?.("AltGraph") === true) {
    return true;
  }

  const isLetter = code.startsWith("Key") && /^\p{Script=Latin}$/u.test(key);
  const isSign = ALTGR_SIGNS.includes(key) && US_PLACES[code]?.includes(key) !== true;

  return ctrlKey && altKey && (isLetter || isSign);
}

/**
 * @description
 * Tell what a key press is a press of, for a shortcut to be read from it. What is typed with AltGr is what it is, with nothing held:
 * the ] of a French or a German keyboard is a ], and the ń of a Polish one is no Control, Alt and N.
 * Control that is held as well, where a browser tells the two apart, is held.
 *
 * @param press - The key press, as the browser tells of it
 * @param platform - The kind of platform the key is pressed on. A Mac has no AltGr.
 * @returns The key press
 */
export function toKeyPress(press: IToldPress, platform: TPlatform): IKeyPress {
  if (platform === EPlatform.APPLE || !isTypedWithAltGr(press)) {
    return press;
  }

  const { altKey, ctrlKey, key, metaKey, shiftKey } = press;

  // The place says what a US keyboard types there, which is not what was typed.
  return { key, code: "", ctrlKey: ctrlKey && !altKey, altKey: false, metaKey, shiftKey };
}
