import type { IShortcut } from "../../src/types/shortcut.type.ts";

import { getSpoken, loadLanguage, speak } from "@satd/language";
import { describe, expect, it } from "vitest";

import { ENamedKey } from "../../src/enums/named-key.enum.ts";
import { EPlatform } from "../../src/enums/platform.enum.ts";
import { formatShortcut, isSameShortcut, parseShortcut, serializeShortcut } from "../../src/helpers/shortcut.helper.ts";



/**
 * @description
 * The z key, with nothing held
 */
const PLAIN: IShortcut = { mod: false, alt: false, shift: false, key: "z" };

/**
 * @description
 * Every key a shortcut can have but the symbols
 */
const KEYS: ReadonlyArray<string> = [
  ..."abcdefghijklmnopqrstuvwxyz0123456789",
  ...Array.from({ length: 24 }, (_, index) => `f${index + 1}`),
  ...Object.values(ENamedKey).filter(key => key !== ENamedKey.PLUS),
];

/**
 * @description
 * Every symbol a shortcut can have for a key, as its text writes it
 */
const SYMBOLS: ReadonlyArray<string> = [..."!\"#$%&'()*,-./:;<=>?@[\\]^_`{|}~", ENamedKey.PLUS];

/**
 * @description
 * Read the reason a text is refused for, which fails the test when the text is read as a shortcut
 *
 * @param text - The text to read
 * @returns What the error says
 */
function refusal(text: string): string {
  const [error, shortcut] = parseShortcut(text);

  expect(shortcut).toBeNull();
  expect(error).toBeInstanceOf(Error);

  return error!.message;
}

/**
 * @description
 * Read a shortcut the tests write as text, which fails the test when the text is not one
 *
 * @param text - The text of the shortcut
 * @returns The shortcut
 */
function shortcut(text: string): IShortcut {
  const [error, read] = parseShortcut(text);

  expect(error).toBeNull();

  return read!;
}

describe("isSameShortcut", () => {
  it("should return true for a shortcut and itself", () => {
    expect(isSameShortcut(PLAIN, PLAIN)).toBe(true);
  });

  it("should return true for two shortcuts with the same key and the same modifiers", () => {
    expect(isSameShortcut({ mod: true, alt: true, shift: true, key: "arrowup" }, { mod: true, alt: true, shift: true, key: "arrowup" })).toBe(true);
    expect(isSameShortcut({ ...PLAIN }, { ...PLAIN })).toBe(true);
  });

  it("should return false for two shortcuts with different keys", () => {
    expect(isSameShortcut(PLAIN, { ...PLAIN, key: "y" })).toBe(false);
  });

  it("should return false when one of them holds a modifier the other does not", () => {
    expect(isSameShortcut(PLAIN, { ...PLAIN, mod: true })).toBe(false);
    expect(isSameShortcut(PLAIN, { ...PLAIN, alt: true })).toBe(false);
    expect(isSameShortcut(PLAIN, { ...PLAIN, shift: true })).toBe(false);
  });

  it("should return false when they hold as many modifiers, but not the same ones", () => {
    expect(isSameShortcut({ ...PLAIN, mod: true }, { ...PLAIN, alt: true })).toBe(false);
    expect(isSameShortcut({ ...PLAIN, alt: true }, { ...PLAIN, shift: true })).toBe(false);
  });
});

describe("parseShortcut", () => {
  it("should read modifiers and a key joined by +", () => {
    expect(parseShortcut("mod+shift+z")).toEqual([null, { mod: true, alt: false, shift: true, key: "z" }]);
    expect(parseShortcut("alt+arrowup")).toEqual([null, { mod: false, alt: true, shift: false, key: "arrowup" }]);
    expect(parseShortcut("mod+alt+shift+f5")).toEqual([null, { mod: true, alt: true, shift: true, key: "f5" }]);
  });

  it("should read a key with nothing held", () => {
    expect(parseShortcut("space")).toEqual([null, { mod: false, alt: false, shift: false, key: "space" }]);
    expect(parseShortcut("?")).toEqual([null, { mod: false, alt: false, shift: false, key: "?" }]);
    expect(parseShortcut("v")).toEqual([null, { mod: false, alt: false, shift: false, key: "v" }]);
  });

  it("should read each modifier on its own", () => {
    expect(parseShortcut("mod+1")).toEqual([null, { mod: true, alt: false, shift: false, key: "1" }]);
    expect(parseShortcut("alt+1")).toEqual([null, { mod: false, alt: true, shift: false, key: "1" }]);
    expect(parseShortcut("shift+1")).toEqual([null, { mod: false, alt: false, shift: true, key: "1" }]);
  });

  it("should read every letter, digit, function key and named key, with shift or without", () => {
    for (const key of KEYS) {
      expect(parseShortcut(key)).toEqual([null, { mod: false, alt: false, shift: false, key }]);
      expect(parseShortcut(`shift+${key}`)).toEqual([null, { mod: false, alt: false, shift: true, key }]);
    }
  });

  it("should read every symbol, with mod and alt or without", () => {
    for (const key of SYMBOLS) {
      expect(parseShortcut(key)).toEqual([null, { mod: false, alt: false, shift: false, key }]);
      expect(parseShortcut(`mod+alt+${key}`)).toEqual([null, { mod: true, alt: true, shift: false, key }]);
    }
  });

  it("should read the minus key as the symbol it types, and the plus key by its name", () => {
    expect(parseShortcut("mod+-")).toEqual([null, { mod: true, alt: false, shift: false, key: "-" }]);
    expect(parseShortcut("mod+plus")).toEqual([null, { mod: true, alt: false, shift: false, key: "plus" }]);
  });

  it("should not mind the case", () => {
    expect(parseShortcut("Mod+Shift+Z")).toEqual([null, { mod: true, alt: false, shift: true, key: "z" }]);
    expect(parseShortcut("ALT+ARROWUP")).toEqual([null, { mod: false, alt: true, shift: false, key: "arrowup" }]);
    expect(parseShortcut("ArrowUp")).toEqual([null, { mod: false, alt: false, shift: false, key: "arrowup" }]);
    expect(parseShortcut("F12")).toEqual([null, { mod: false, alt: false, shift: false, key: "f12" }]);
    expect(parseShortcut("Mod+Plus")).toEqual([null, { mod: true, alt: false, shift: false, key: "plus" }]);
  });

  it("should read a letter in upper case as the letter, without shift", () => {
    expect(parseShortcut("A")).toEqual([null, { mod: false, alt: false, shift: false, key: "a" }]);
  });

  it("should not mind the order", () => {
    const expected = [null, { mod: true, alt: true, shift: true, key: "z" }];

    for (const text of ["mod+alt+shift+z", "shift+alt+mod+z", "alt+shift+mod+z", "z+mod+alt+shift", "shift+z+mod+alt", "alt+mod+z+shift"]) {
      expect(parseShortcut(text)).toEqual(expected);
    }
  });

  it("should not mind the spaces around a part", () => {
    expect(parseShortcut(" mod + shift + z ")).toEqual([null, { mod: true, alt: false, shift: true, key: "z" }]);
    expect(parseShortcut("mod+\tz\n")).toEqual([null, { mod: true, alt: false, shift: false, key: "z" }]);
    expect(parseShortcut("  ?  ")).toEqual([null, { mod: false, alt: false, shift: false, key: "?" }]);
    expect(parseShortcut("mod + plus")).toEqual([null, { mod: true, alt: false, shift: false, key: "plus" }]);
  });

  it("should refuse a text with nothing in it", () => {
    for (const text of ["", " ", "\t\n"]) {
      expect(refusal(text)).toBe(`"${text}" is not a shortcut: it is empty`);
    }
  });

  it("should refuse a + with nothing on one side of it", () => {
    for (const text of ["mod+", "+z", "mod++z", "mod+ +z", "+", "mod++", "mod+shift+"]) {
      expect(refusal(text)).toBe(`"${text}" is not a shortcut: a "+" has nothing on one side of it, and the plus key is written "plus"`);
    }
  });

  it("should refuse a part that is neither a modifier nor a key, and tell which", () => {
    expect(refusal("ctrl+z")).toBe("\"ctrl+z\" is not a shortcut: \"ctrl\" is neither a modifier nor a key");
    expect(refusal("mod+esc")).toBe("\"mod+esc\" is not a shortcut: \"esc\" is neither a modifier nor a key");
    expect(refusal("Cmd+Z")).toBe("\"Cmd+Z\" is not a shortcut: \"cmd\" is neither a modifier nor a key");

    for (const text of ["meta+z", "control+z", "option+z", "mod+zz", "mod+f25", "mod+é", "mod+minus", "mod+arrow up", "undo", "mod-z", "mod z"]) {
      expect(refusal(text)).toMatch(/is neither a modifier nor a key$/);
    }
  });

  it("should refuse a letter that is not one from a to z, even one that becomes one in lower case", () => {
    expect(refusal("mod+\u212A")).toBe("\"mod+\u212A\" is not a shortcut: \"\u212A\" is neither a modifier nor a key");
    expect(refusal("\u212A")).toMatch(/is neither a modifier nor a key$/);
    expect(refusal("bac\u212Aspace")).toMatch(/is neither a modifier nor a key$/);
    expect(refusal("mod+\u0130")).toMatch(/is neither a modifier nor a key$/);
  });

  it("should tell the first of two parts that are neither a modifier nor a key", () => {
    expect(refusal("ctrl+cmd+z")).toBe("\"ctrl+cmd+z\" is not a shortcut: \"ctrl\" is neither a modifier nor a key");
  });

  it("should refuse a modifier written twice, and tell which", () => {
    expect(refusal("mod+mod+z")).toBe("\"mod+mod+z\" is not a shortcut: \"mod\" is written twice");
    expect(refusal("shift+z+Shift")).toBe("\"shift+z+Shift\" is not a shortcut: \"shift\" is written twice");
    expect(refusal("alt+mod+alt+z")).toBe("\"alt+mod+alt+z\" is not a shortcut: \"alt\" is written twice");
  });

  it("should refuse modifiers with no key", () => {
    for (const text of ["mod", "shift", "mod+alt", "mod+alt+shift"]) {
      expect(refusal(text)).toBe(`"${text}" is not a shortcut: it has no key`);
    }
  });

  it("should refuse more than one key", () => {
    for (const text of ["a+b", "mod+a+b", "1+2+3", "g+g", "k+mod+s", "enter+space", "?+/"]) {
      expect(refusal(text)).toMatch(/: it has more than one key$/);
    }
  });

  it("should refuse shift with a symbol, which Shift is part of typing", () => {
    expect(refusal("shift+?")).toBe("\"shift+?\" is not a shortcut: Shift is part of what types a symbol, so \"shift\" does not go with \"?\"");
    expect(refusal("mod+shift+plus")).toBe("\"mod+shift+plus\" is not a shortcut: Shift is part of what types a symbol, so \"shift\" does not go with \"plus\"");

    for (const key of SYMBOLS) {
      expect(refusal(`shift+${key}`)).toMatch(/so "shift" does not go with/);
    }
  });

  it("should give back an error and no shortcut, without throwing", () => {
    const [error, shortcut] = parseShortcut("not a shortcut");

    expect(error).toBeInstanceOf(Error);
    expect(shortcut).toBeNull();
  });
});

describe("serializeShortcut", () => {
  it("should write the modifiers a shortcut holds, then its key, joined by +", () => {
    expect(serializeShortcut({ mod: true, alt: false, shift: true, key: "z" })).toBe("mod+shift+z");
    expect(serializeShortcut({ mod: false, alt: true, shift: false, key: "arrowup" })).toBe("alt+arrowup");
  });

  it("should write the modifiers in the order mod, alt, shift", () => {
    expect(serializeShortcut({ shift: true, alt: true, mod: true, key: "f5" })).toBe("mod+alt+shift+f5");
    expect(serializeShortcut({ shift: true, alt: true, mod: false, key: "1" })).toBe("alt+shift+1");
    expect(serializeShortcut({ shift: true, alt: false, mod: true, key: "1" })).toBe("mod+shift+1");
    expect(serializeShortcut({ shift: false, alt: true, mod: true, key: "1" })).toBe("mod+alt+1");
  });

  it("should write a key with nothing held as the key alone", () => {
    expect(serializeShortcut({ mod: false, alt: false, shift: false, key: "space" })).toBe("space");
    expect(serializeShortcut({ mod: false, alt: false, shift: false, key: "?" })).toBe("?");
  });

  it("should write the plus key by its name, so that no + is taken for a key", () => {
    expect(serializeShortcut({ mod: true, alt: false, shift: false, key: "plus" })).toBe("mod+plus");
    expect(serializeShortcut({ mod: true, alt: false, shift: false, key: "-" })).toBe("mod+-");
  });

  it("should write every shortcut as a text that reads back as the same shortcut", () => {
    for (const key of KEYS) {
      for (const held of [PLAIN, { mod: true, alt: false, shift: true }, { mod: true, alt: true, shift: true }]) {
        expect(parseShortcut(serializeShortcut({ ...held, key }))).toEqual([null, { ...held, key }]);
      }
    }

    for (const key of SYMBOLS) {
      for (const held of [PLAIN, { mod: true, alt: false, shift: false }, { mod: true, alt: true, shift: false }]) {
        expect(parseShortcut(serializeShortcut({ ...held, key }))).toEqual([null, { ...held, key }]);
      }
    }
  });

  it("should write a text read with another case, order and spacing in its one form", () => {
    for (const text of ["mod+alt+shift+z", "Shift + Alt + Mod + Z", "z+SHIFT+mod+alt", " alt+z+mod+shift "]) {
      expect(serializeShortcut(shortcut(text))).toBe("mod+alt+shift+z");
    }
  });
});

describe("formatShortcut", () => {
  it("should keep its keys in order where the language runs to the left", async () => {
    const before = getSpoken();

    await loadLanguage("ar");

    expect(formatShortcut(shortcut("mod+k"), EPlatform.APPLE)).toBe("\u2066⌘K\u2069");
    expect(formatShortcut(shortcut("mod+."), EPlatform.OTHER)).toBe("\u2066Ctrl+.\u2069");

    speak(before);
  });

  it("should write Apple's symbols with nothing between them", () => {
    expect(formatShortcut(shortcut("mod+z"), EPlatform.APPLE)).toBe("⌘Z");
    expect(formatShortcut(shortcut("alt+z"), EPlatform.APPLE)).toBe("⌥Z");
    expect(formatShortcut(shortcut("shift+z"), EPlatform.APPLE)).toBe("⇧Z");
    expect(formatShortcut(shortcut("mod+shift+z"), EPlatform.APPLE)).toBe("⇧⌘Z");
  });

  it("should write Apple's modifiers in the order Option, Shift, Command", () => {
    expect(formatShortcut(shortcut("mod+alt+shift+z"), EPlatform.APPLE)).toBe("⌥⇧⌘Z");
    expect(formatShortcut(shortcut("mod+alt+z"), EPlatform.APPLE)).toBe("⌥⌘Z");
    expect(formatShortcut(shortcut("alt+shift+z"), EPlatform.APPLE)).toBe("⌥⇧Z");
  });

  it("should write the names of the other platforms joined by +", () => {
    expect(formatShortcut(shortcut("mod+z"), EPlatform.OTHER)).toBe("Ctrl+Z");
    expect(formatShortcut(shortcut("alt+z"), EPlatform.OTHER)).toBe("Alt+Z");
    expect(formatShortcut(shortcut("shift+z"), EPlatform.OTHER)).toBe("Shift+Z");
    expect(formatShortcut(shortcut("mod+shift+z"), EPlatform.OTHER)).toBe("Ctrl+Shift+Z");
  });

  it("should write the modifiers of the other platforms in the order Ctrl, Alt, Shift", () => {
    expect(formatShortcut(shortcut("mod+alt+shift+z"), EPlatform.OTHER)).toBe("Ctrl+Alt+Shift+Z");
    expect(formatShortcut(shortcut("mod+alt+z"), EPlatform.OTHER)).toBe("Ctrl+Alt+Z");
    expect(formatShortcut(shortcut("alt+shift+z"), EPlatform.OTHER)).toBe("Alt+Shift+Z");
  });

  it("should write a key with nothing held as the key alone", () => {
    for (const platform of [EPlatform.APPLE, EPlatform.OTHER]) {
      expect(formatShortcut(shortcut("v"), platform)).toBe("V");
      expect(formatShortcut(shortcut("?"), platform)).toBe("?");
      expect(formatShortcut(shortcut("space"), platform)).toBe("Space");
    }
  });

  it("should write letters and function keys in upper case, and digits and symbols as they are", () => {
    for (const platform of [EPlatform.APPLE, EPlatform.OTHER]) {
      expect(formatShortcut(shortcut("a"), platform)).toBe("A");
      expect(formatShortcut(shortcut("f12"), platform)).toBe("F12");
      expect(formatShortcut(shortcut("7"), platform)).toBe("7");
      expect(formatShortcut(shortcut("["), platform)).toBe("[");
      expect(formatShortcut(shortcut("-"), platform)).toBe("-");
    }
  });

  it("should write the named keys as Apple's keyboards print them", () => {
    expect(Object.values(ENamedKey).map(key => formatShortcut(shortcut(key), EPlatform.APPLE))).toEqual([
      "Space",
      "↩",
      "⎋",
      "⌫",
      "⌦",
      "⇥",
      "↑",
      "↓",
      "←",
      "→",
      "↖",
      "↘",
      "⇞",
      "⇟",
      "+",
    ]);
  });

  it("should write the named keys as the other platforms call them", () => {
    expect(Object.values(ENamedKey).map(key => formatShortcut(shortcut(key), EPlatform.OTHER))).toEqual([
      "Space",
      "Enter",
      "Esc",
      "Backspace",
      "Delete",
      "Tab",
      "↑",
      "↓",
      "←",
      "→",
      "Home",
      "End",
      "Page Up",
      "Page Down",
      "+",
    ]);
  });

  it("should write a named key after the modifiers held with it", () => {
    expect(formatShortcut(shortcut("alt+arrowup"), EPlatform.APPLE)).toBe("⌥↑");
    expect(formatShortcut(shortcut("alt+arrowup"), EPlatform.OTHER)).toBe("Alt+↑");
    expect(formatShortcut(shortcut("mod+shift+enter"), EPlatform.APPLE)).toBe("⇧⌘↩");
    expect(formatShortcut(shortcut("mod+shift+enter"), EPlatform.OTHER)).toBe("Ctrl+Shift+Enter");
    expect(formatShortcut(shortcut("mod+pagedown"), EPlatform.OTHER)).toBe("Ctrl+Page Down");
  });

  it("should write the plus key as the symbol it types", () => {
    expect(formatShortcut(shortcut("mod+plus"), EPlatform.APPLE)).toBe("⌘+");
    expect(formatShortcut(shortcut("mod+plus"), EPlatform.OTHER)).toBe("Ctrl++");
  });
});
