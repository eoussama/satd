import type { TNullable } from "@eoussama/core";

import type { TPlatform } from "../../src/enums/platform.enum.ts";
import type { IKeyPress } from "../../src/types/key-press.type.ts";

import { describe, expect, it } from "vitest";

import { EPlatform } from "../../src/enums/platform.enum.ts";
import { readShortcut } from "../../src/helpers/key-press.helper.ts";
import { serializeShortcut } from "../../src/helpers/shortcut.helper.ts";



/**
 * @description
 * What can be held while a key is pressed
 */
type THeld = Partial<Pick<IKeyPress, "ctrlKey" | "metaKey" | "shiftKey" | "altKey">>;

/**
 * @description
 * Both kinds of platform, for what is read the same on each
 */
const PLATFORMS: ReadonlyArray<TPlatform> = [EPlatform.APPLE, EPlatform.OTHER];

/**
 * @description
 * Make a key press the way a browser tells of one
 *
 * @param key - What the key types, or what it is called
 * @param code - The place of the key on the keyboard
 * @param held - The modifiers held, none unless given
 * @returns The key press
 */
function press(key: string, code: string, held: THeld = {}): IKeyPress {
  return { key, code, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...held };
}

/**
 * @description
 * Read the shortcut a key press makes, as the text a shortcut is written in
 *
 * @param keyPress - The key press
 * @param platform - The kind of platform the key is pressed on
 * @returns The text of the shortcut, or null if the press makes none
 */
function read(keyPress: IKeyPress, platform: TPlatform): TNullable<string> {
  const shortcut = readShortcut(keyPress, platform);

  return shortcut === null ? null : serializeShortcut(shortcut);
}

describe("readShortcut", () => {
  describe("the modifiers", () => {
    it("should read Command as mod on Apple's platforms", () => {
      expect(readShortcut(press("z", "KeyZ", { metaKey: true }), EPlatform.APPLE)).toEqual({ mod: true, alt: false, shift: false, key: "z" });
    });

    it("should read Control as mod on the other platforms", () => {
      expect(readShortcut(press("z", "KeyZ", { ctrlKey: true }), EPlatform.OTHER)).toEqual({ mod: true, alt: false, shift: false, key: "z" });
    });

    it("should read Alt and Shift as themselves on both", () => {
      for (const platform of PLATFORMS) {
        expect(read(press("ArrowUp", "ArrowUp", { altKey: true }), platform)).toBe("alt+arrowup");
        expect(read(press("Z", "KeyZ", { shiftKey: true }), platform)).toBe("shift+z");
        expect(read(press("ArrowUp", "ArrowUp", { altKey: true, shiftKey: true }), platform)).toBe("alt+shift+arrowup");
      }
    });

    it("should read every modifier held at once", () => {
      expect(read(press("F5", "F5", { metaKey: true, altKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("mod+alt+shift+f5");
      expect(read(press("F5", "F5", { ctrlKey: true, altKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+alt+shift+f5");
    });

    it("should read a key with nothing held", () => {
      for (const platform of PLATFORMS) {
        expect(readShortcut(press("v", "KeyV"), platform)).toEqual({ mod: false, alt: false, shift: false, key: "v" });
      }
    });

    it("should read no shortcut with Control held on Apple's platforms", () => {
      expect(read(press("z", "KeyZ", { ctrlKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("z", "KeyZ", { ctrlKey: true, metaKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("ArrowUp", "ArrowUp", { ctrlKey: true }), EPlatform.APPLE)).toBeNull();
    });

    it("should read no shortcut with the Windows key held on the other platforms", () => {
      expect(read(press("z", "KeyZ", { metaKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("z", "KeyZ", { metaKey: true, ctrlKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("ArrowUp", "ArrowUp", { metaKey: true }), EPlatform.OTHER)).toBeNull();
    });

    it("should read no shortcut from a key an input method takes to compose with", () => {
      for (const platform of PLATFORMS) {
        expect(read(press("Process", "KeyA"), platform)).toBeNull();
        expect(read(press("Process", "Enter"), platform)).toBeNull();
        expect(read(press("Process", "Digit1"), platform)).toBeNull();
      }
    });
  });

  describe("the keys that type nothing", () => {
    it("should read each by the name a browser gives it", () => {
      const names = ["Enter", "Escape", "Backspace", "Delete", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"];

      for (const platform of PLATFORMS) {
        for (const name of names) {
          expect(read(press(name, name), platform)).toBe(name.toLowerCase());
        }
      }
    });

    it("should read f1 to f24", () => {
      for (let number = 1; number <= 24; number++) {
        expect(read(press(`F${number}`, `F${number}`), EPlatform.OTHER)).toBe(`f${number}`);
      }
    });

    it("should read the space bar", () => {
      for (const platform of PLATFORMS) {
        expect(read(press(" ", "Space"), platform)).toBe("space");
      }
    });

    it("should keep Shift with them", () => {
      expect(read(press("Tab", "Tab", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+tab");
      expect(read(press(" ", "Space", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+space");
      expect(read(press("Enter", "Enter", { shiftKey: true, metaKey: true }), EPlatform.APPLE)).toBe("mod+shift+enter");
      expect(read(press("F3", "F3", { shiftKey: true }), EPlatform.APPLE)).toBe("shift+f3");
    });

    it("should read the numpad's enter as enter", () => {
      expect(read(press("Enter", "NumpadEnter"), EPlatform.OTHER)).toBe("enter");
    });

    it("should read the numpad's keys as arrows and the like while Num Lock is off", () => {
      expect(read(press("ArrowUp", "Numpad8"), EPlatform.OTHER)).toBe("arrowup");
      expect(read(press("Home", "Numpad7"), EPlatform.OTHER)).toBe("home");
      expect(read(press("PageDown", "Numpad3"), EPlatform.OTHER)).toBe("pagedown");
      expect(read(press("Delete", "NumpadDecimal"), EPlatform.OTHER)).toBe("delete");
    });

    it("should read no shortcut from a key whose name a shortcut does not have", () => {
      for (const platform of PLATFORMS) {
        expect(read(press("Insert", "Insert"), platform)).toBeNull();
        expect(read(press("Insert", "Numpad0"), platform)).toBeNull();
        expect(read(press("Clear", "Numpad5"), platform)).toBeNull();
        expect(read(press("ContextMenu", "ContextMenu"), platform)).toBeNull();
        expect(read(press("PrintScreen", "PrintScreen"), platform)).toBeNull();
        expect(read(press("F25", "F25"), platform)).toBeNull();
      }
    });

    it("should read no shortcut from such a key in a place where a US keyboard has a key", () => {
      for (const platform of PLATFORMS) {
        expect(read(press("ZenkakuHankaku", "Backquote"), platform)).toBeNull();
        expect(read(press("Hankaku", "Backquote"), platform)).toBeNull();
        expect(read(press("Zenkaku", "Backquote", { altKey: true }), platform)).toBeNull();
        expect(read(press("Insert", "KeyI"), platform)).toBeNull();
        expect(read(press("ContextMenu", "Digit1"), platform)).toBeNull();
      }
    });
  });

  describe("the letters", () => {
    it("should read every letter a key types", () => {
      for (const letter of "abcdefghijklmnopqrstuvwxyz") {
        expect(read(press(letter, `Key${letter.toUpperCase()}`), EPlatform.OTHER)).toBe(letter);
      }
    });

    it("should read a letter typed with Shift as the letter with shift", () => {
      expect(read(press("A", "KeyA", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+a");
      expect(read(press("Z", "KeyZ", { shiftKey: true, metaKey: true }), EPlatform.APPLE)).toBe("mod+shift+z");
    });

    it("should read a letter typed under Caps Lock as the letter, with shift only if Shift is held", () => {
      expect(read(press("A", "KeyA"), EPlatform.OTHER)).toBe("a");
      expect(read(press("a", "KeyA", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+a");
    });

    it("should read the letter a layout types, not the one a US keyboard has in its place", () => {
      expect(read(press("a", "KeyQ"), EPlatform.OTHER)).toBe("a");
      expect(read(press("z", "KeyW", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+z");
      expect(read(press("z", "KeyY", { metaKey: true }), EPlatform.APPLE)).toBe("mod+z");
      expect(read(press("m", "Semicolon"), EPlatform.OTHER)).toBe("m");
      expect(read(press("s", "Semicolon"), EPlatform.OTHER)).toBe("s");
    });

    it("should read the letter a US keyboard has in the place of a key that types no letter from a to z", () => {
      expect(read(press("я", "KeyZ"), EPlatform.OTHER)).toBe("z");
      expect(read(press("я", "KeyZ", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+z");
      expect(read(press("Я", "KeyZ", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+shift+z");
      expect(read(press("ض", "KeyQ"), EPlatform.OTHER)).toBe("q");
      expect(read(press("ω", "KeyV", { metaKey: true }), EPlatform.APPLE)).toBe("mod+v");
      expect(read(press("ש", "KeyA"), EPlatform.OTHER)).toBe("a");
      expect(read(press("ı", "KeyI"), EPlatform.OTHER)).toBe("i");
      expect(read(press("İ", "KeyI", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+i");
    });
  });

  describe("the digits", () => {
    it("should read every key of the row of digits as its digit", () => {
      for (const digit of "0123456789") {
        expect(read(press(digit, `Digit${digit}`), EPlatform.OTHER)).toBe(digit);
      }
    });

    it("should read the digit and shift where Shift types a symbol with the key", () => {
      expect(read(press("!", "Digit1", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+1");
      expect(read(press("@", "Digit2", { shiftKey: true, metaKey: true }), EPlatform.APPLE)).toBe("mod+shift+2");
      expect(read(press("/", "Digit7", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+7");
      expect(read(press("=", "Digit0", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+0");
    });

    it("should read the digit where the key types a symbol alone and the digit with Shift", () => {
      expect(read(press("&", "Digit1"), EPlatform.OTHER)).toBe("1");
      expect(read(press("1", "Digit1", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+1");
      expect(read(press("é", "Digit2", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+2");
      expect(read(press("_", "Digit8"), EPlatform.OTHER)).toBe("8");
    });

    it("should read the digit where the key types a digit of another script", () => {
      expect(read(press("١", "Digit1"), EPlatform.OTHER)).toBe("1");
      expect(read(press("۰", "Digit0"), EPlatform.OTHER)).toBe("0");
    });

    it("should read the digits the numpad types", () => {
      for (const digit of "0123456789") {
        expect(read(press(digit, `Numpad${digit}`), EPlatform.OTHER)).toBe(digit);
      }

      expect(read(press("5", "Numpad5", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+5");
    });
  });

  describe("plus and minus", () => {
    it("should read the keys a US keyboard types them with", () => {
      expect(read(press("-", "Minus"), EPlatform.OTHER)).toBe("-");
      expect(read(press("+", "Equal", { shiftKey: true }), EPlatform.OTHER)).toBe("plus");
      expect(read(press("-", "Minus", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
      expect(read(press("+", "Equal", { shiftKey: true, metaKey: true }), EPlatform.APPLE)).toBe("mod+plus");
    });

    it("should read the keys other layouts type them with", () => {
      expect(read(press("+", "BracketRight"), EPlatform.OTHER)).toBe("plus");
      expect(read(press("-", "Slash", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
    });

    it("should read the numpad's", () => {
      expect(read(press("+", "NumpadAdd"), EPlatform.OTHER)).toBe("plus");
      expect(read(press("-", "NumpadSubtract"), EPlatform.OTHER)).toBe("-");
      expect(read(press("+", "NumpadAdd", { metaKey: true }), EPlatform.APPLE)).toBe("mod+plus");
      expect(read(press("+", "NumpadAdd", { shiftKey: true }), EPlatform.OTHER)).toBe("plus");
    });

    it("should read them where a layout types them with a key of the row of digits", () => {
      expect(read(press("-", "Digit6"), EPlatform.OTHER)).toBe("-");
      expect(read(press("-", "Digit6", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
      expect(read(press("+", "Digit1", { shiftKey: true }), EPlatform.OTHER)).toBe("plus");
      expect(read(press("+", "Digit1", { shiftKey: true, ctrlKey: true }), EPlatform.OTHER)).toBe("mod+plus");
    });

    it("should read the digit of such a key when it types the digit", () => {
      expect(read(press("6", "Digit6", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+6");
      expect(read(press("1", "Digit1"), EPlatform.OTHER)).toBe("1");
    });
  });

  describe("the question mark", () => {
    it("should read it where a layout types it with a key of the row of digits", () => {
      expect(read(press("?", "Digit7", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("?", "Digit7", { shiftKey: true, ctrlKey: true }), EPlatform.OTHER)).toBe("mod+?");
      expect(read(press("?", "Digit7", { shiftKey: true, metaKey: true }), EPlatform.APPLE)).toBe("mod+?");
      expect(read(press("?", "Digit6", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
    });

    it("should read the digit of such a key when it types the digit", () => {
      expect(read(press("7", "Digit7"), EPlatform.OTHER)).toBe("7");
      expect(read(press("7", "Digit7", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+7");
    });

    it("should read the digit of such a key with Option held on Apple's platforms", () => {
      expect(read(press("?", "Digit7", { shiftKey: true, altKey: true }), EPlatform.APPLE)).toBe("alt+shift+7");
    });
  });

  describe("the symbols", () => {
    it("should read every symbol a key types, but + as plus", () => {
      for (const symbol of "!\"#$%&'()*,-./:;<=>?@[\\]^_`{|}~") {
        expect(read(press(symbol, "IntlBackslash"), EPlatform.OTHER)).toBe(symbol);
      }

      expect(read(press("+", "IntlBackslash"), EPlatform.OTHER)).toBe("plus");
    });

    it("should read a symbol as one shortcut whether Shift types it or not", () => {
      expect(read(press("?", "Slash", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("?", "KeyM", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("?", "Minus", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("?", "Slash"), EPlatform.OTHER)).toBe("?");
    });

    it("should read a symbol without shift, and with whatever else is held", () => {
      expect(readShortcut(press("{", "BracketLeft", { shiftKey: true, ctrlKey: true, altKey: true }), EPlatform.OTHER)).toEqual({ mod: true, alt: true, shift: false, key: "{" });
      expect(readShortcut(press("?", "Slash", { shiftKey: true, metaKey: true }), EPlatform.APPLE)).toEqual({ mod: true, alt: false, shift: false, key: "?" });
      expect(read(press("[", "BracketLeft", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+[");
      expect(read(press("/", "Slash", { altKey: true }), EPlatform.OTHER)).toBe("alt+/");
    });

    it("should read the symbol a layout types with a key that is a letter on a US keyboard", () => {
      expect(read(press(",", "KeyM"), EPlatform.OTHER)).toBe(",");
      expect(read(press(";", "KeyZ", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+;");
    });

    it("should read such a symbol on a layout without the letter too, which nothing tells from one that has it elsewhere", () => {
      expect(read(press("~", "KeyZ", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+~");
      expect(read(press("ئ", "KeyZ", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+z");
    });

    it("should read the symbols the numpad types", () => {
      expect(read(press("*", "NumpadMultiply"), EPlatform.OTHER)).toBe("*");
      expect(read(press("/", "NumpadDivide"), EPlatform.OTHER)).toBe("/");
      expect(read(press(".", "NumpadDecimal"), EPlatform.OTHER)).toBe(".");
      expect(read(press(",", "NumpadDecimal"), EPlatform.OTHER)).toBe(",");
      expect(read(press("=", "NumpadEqual"), EPlatform.APPLE)).toBe("=");
    });

    it("should read a symbol typed with AltGr as held with mod and alt, where the browser says Control and Alt are", () => {
      expect(read(press("@", "KeyQ", { ctrlKey: true, altKey: true }), EPlatform.OTHER)).toBe("mod+alt+@");
      expect(read(press("]", "Minus", { ctrlKey: true, altKey: true }), EPlatform.OTHER)).toBe("mod+alt+]");
      expect(read(press("]", "Minus"), EPlatform.OTHER)).toBe("]");
    });

    it("should read the digit of a key of the row of digits that AltGr types a symbol with", () => {
      expect(read(press("[", "Digit5", { ctrlKey: true, altKey: true }), EPlatform.OTHER)).toBe("mod+alt+5");
      expect(read(press("[", "Digit5"), EPlatform.OTHER)).toBe("5");
    });
  });

  describe("the keys that type nothing a shortcut has", () => {
    it("should read what a US keyboard has in their place", () => {
      const places = [
        ["Backquote", "`"],
        ["Minus", "-"],
        ["Equal", "="],
        ["BracketLeft", "["],
        ["BracketRight", "]"],
        ["Backslash", "\\"],
        ["Semicolon", ";"],
        ["Quote", "'"],
        ["Comma", ","],
        ["Period", "."],
        ["Slash", "/"],
      ] as const;

      for (const [code, key] of places) {
        expect(read(press("ж", code), EPlatform.OTHER)).toBe(key);
        expect(read(press("ж", code, { ctrlKey: true }), EPlatform.OTHER)).toBe(`mod+${key}`);
      }
    });

    it("should read what a US keyboard types there with Shift when Shift is held, without shift", () => {
      const places = [
        ["Backquote", "~"],
        ["Minus", "_"],
        ["Equal", "plus"],
        ["BracketLeft", "{"],
        ["BracketRight", "}"],
        ["Backslash", "|"],
        ["Semicolon", ":"],
        ["Quote", "\""],
        ["Comma", "<"],
        ["Period", ">"],
        ["Slash", "?"],
      ] as const;

      for (const [code, key] of places) {
        expect(read(press("Ж", code, { shiftKey: true }), EPlatform.OTHER)).toBe(key);
        expect(read(press("Ж", code, { shiftKey: true, metaKey: true }), EPlatform.APPLE)).toBe(`mod+${key}`);
      }
    });

    it("should read the keys of layouts that type letters where a US keyboard has symbols", () => {
      expect(read(press("ö", "Semicolon"), EPlatform.OTHER)).toBe(";");
      expect(read(press("Ö", "Semicolon", { shiftKey: true }), EPlatform.OTHER)).toBe(":");
      expect(read(press("х", "BracketLeft"), EPlatform.OTHER)).toBe("[");
      expect(read(press("ъ", "BracketRight", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+]");
      expect(read(press("ج", "BracketLeft"), EPlatform.OTHER)).toBe("[");
      expect(read(press("ß", "Minus", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
    });

    it("should read a key that only starts an accent", () => {
      expect(read(press("Dead", "BracketLeft"), EPlatform.OTHER)).toBe("[");
      expect(read(press("Dead", "Quote"), EPlatform.OTHER)).toBe("'");
      expect(read(press("Dead", "Equal", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+=");
      expect(read(press("Dead", "Digit6", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+6");
      expect(read(press("Dead", "KeyE", { altKey: true }), EPlatform.APPLE)).toBe("alt+e");
      expect(read(press("Dead", "KeyN", { altKey: true, metaKey: true }), EPlatform.APPLE)).toBe("mod+alt+n");
    });

    it("should read a key the browser knows nothing of but its place", () => {
      expect(read(press("Unidentified", "KeyA"), EPlatform.OTHER)).toBe("a");
      expect(read(press("Unidentified", "Slash", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+/");
      expect(read(press("Unidentified", "Digit3", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+3");
      expect(read(press("Unidentified", "KeyA", { altKey: true }), EPlatform.APPLE)).toBe("alt+a");
    });

    it("should read the space bar when it types a space of another kind", () => {
      expect(read(press("\u00A0", "Space"), EPlatform.OTHER)).toBe("space");
      expect(read(press("\u00A0", "Space", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+space");
    });

    it("should read no shortcut from a place where a US keyboard has no key", () => {
      for (const platform of PLATFORMS) {
        expect(read(press("ж", "IntlBackslash"), platform)).toBeNull();
        expect(read(press("¥", "IntlYen"), platform)).toBeNull();
        expect(read(press("ж", "Numpad5"), platform)).toBeNull();
        expect(read(press("Unidentified", ""), platform)).toBeNull();
        expect(read(press("", ""), platform)).toBeNull();
      }
    });
  });

  describe("the keys pressed with Option on Apple's platforms", () => {
    it("should read the letter a US keyboard has in the place of a key Option types a symbol with", () => {
      expect(read(press("Ω", "KeyZ", { altKey: true }), EPlatform.APPLE)).toBe("alt+z");
      expect(read(press("¸", "KeyZ", { altKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("alt+shift+z");
      expect(read(press("Ω", "KeyZ", { altKey: true, metaKey: true }), EPlatform.APPLE)).toBe("mod+alt+z");
    });

    it("should read that letter even when the symbol is one a shortcut has", () => {
      expect(read(press("@", "KeyL", { altKey: true }), EPlatform.APPLE)).toBe("alt+l");
      expect(read(press("|", "KeyL", { altKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("alt+shift+l");
    });

    it("should read that letter where another layout has another one, which Option leaves no way to tell", () => {
      expect(read(press("æ", "KeyQ", { altKey: true }), EPlatform.APPLE)).toBe("alt+q");
      expect(read(press("Ω", "KeyY", { altKey: true }), EPlatform.APPLE)).toBe("alt+y");
    });

    it("should read the digit of a key of the row of digits", () => {
      expect(read(press("¶", "Digit7", { altKey: true }), EPlatform.APPLE)).toBe("alt+7");
      expect(read(press("[", "Digit5", { altKey: true }), EPlatform.APPLE)).toBe("alt+5");
      expect(read(press("€", "Digit2", { altKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("alt+shift+2");
      expect(read(press("-", "Digit6", { altKey: true }), EPlatform.APPLE)).toBe("alt+6");
    });

    it("should read the symbol a US keyboard has in the place of the key", () => {
      expect(read(press("÷", "Slash", { altKey: true }), EPlatform.APPLE)).toBe("alt+/");
      expect(read(press("¿", "Slash", { altKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("alt+?");
      expect(read(press("–", "Minus", { altKey: true }), EPlatform.APPLE)).toBe("alt+-");
      expect(read(press("≠", "Equal", { altKey: true }), EPlatform.APPLE)).toBe("alt+=");
      expect(read(press("±", "Equal", { altKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("alt+plus");
      expect(read(press("+", "BracketRight", { altKey: true }), EPlatform.APPLE)).toBe("alt+]");
    });

    it("should read the space bar, which Option types a space of another kind with", () => {
      expect(read(press("\u00A0", "Space", { altKey: true }), EPlatform.APPLE)).toBe("alt+space");
      expect(read(press(" ", "Space", { altKey: true }), EPlatform.APPLE)).toBe("alt+space");
    });

    it("should read a key that types nothing by its name all the same", () => {
      expect(read(press("ArrowUp", "ArrowUp", { altKey: true }), EPlatform.APPLE)).toBe("alt+arrowup");
      expect(read(press("Backspace", "Backspace", { altKey: true }), EPlatform.APPLE)).toBe("alt+backspace");
      expect(read(press("F5", "F5", { altKey: true }), EPlatform.APPLE)).toBe("alt+f5");
    });

    it("should read what a key types where a US keyboard has nothing in its place", () => {
      expect(read(press("5", "Numpad5", { altKey: true }), EPlatform.APPLE)).toBe("alt+5");
      expect(read(press("+", "NumpadAdd", { altKey: true }), EPlatform.APPLE)).toBe("alt+plus");
      expect(read(press("<", "IntlBackslash", { altKey: true }), EPlatform.APPLE)).toBe("alt+<");
      expect(read(press("≤", "IntlBackslash", { altKey: true }), EPlatform.APPLE)).toBeNull();
    });

    it("should read what a key types when Option is not held", () => {
      expect(read(press("a", "KeyQ", { metaKey: true }), EPlatform.APPLE)).toBe("mod+a");
      expect(read(press("@", "KeyL"), EPlatform.APPLE)).toBe("@");
    });

    it("should read what a key types with Alt held on the other platforms, where Alt changes nothing of it", () => {
      expect(read(press("a", "KeyQ", { altKey: true }), EPlatform.OTHER)).toBe("alt+a");
      expect(read(press("@", "KeyL", { altKey: true }), EPlatform.OTHER)).toBe("alt+@");
      expect(read(press("-", "Digit6", { altKey: true }), EPlatform.OTHER)).toBe("alt+-");
    });
  });

  describe("the presses that make no shortcut", () => {
    it("should read none from a modifier pressed alone", () => {
      expect(read(press("Shift", "ShiftLeft", { shiftKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("Shift", "ShiftRight", { shiftKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("Control", "ControlLeft", { ctrlKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("Control", "ControlLeft", { ctrlKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("Alt", "AltLeft", { altKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("Alt", "AltLeft", { altKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("Meta", "MetaLeft", { metaKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("Meta", "MetaLeft", { metaKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("AltGraph", "AltRight"), EPlatform.OTHER)).toBeNull();
    });

    it("should read none from a modifier pressed while others are held", () => {
      expect(read(press("Shift", "ShiftLeft", { shiftKey: true, ctrlKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("Alt", "AltLeft", { altKey: true, metaKey: true, shiftKey: true }), EPlatform.APPLE)).toBeNull();
    });

    it("should read none from a key that locks", () => {
      for (const platform of PLATFORMS) {
        expect(read(press("CapsLock", "CapsLock"), platform)).toBeNull();
        expect(read(press("NumLock", "NumLock"), platform)).toBeNull();
        expect(read(press("ScrollLock", "ScrollLock"), platform)).toBeNull();
      }
    });

    it("should read none from a modifier or a lock a keyboard has in the place of another key", () => {
      expect(read(press("Control", "KeyA", { ctrlKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("Meta", "KeyA", { metaKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("Shift", "Space", { shiftKey: true }), EPlatform.OTHER)).toBeNull();
      expect(read(press("Alt", "Digit1", { altKey: true }), EPlatform.APPLE)).toBeNull();
      expect(read(press("AltGraph", "Slash"), EPlatform.OTHER)).toBeNull();
      expect(read(press("CapsLock", "Backquote"), EPlatform.OTHER)).toBeNull();
    });
  });

  describe("the layouts", () => {
    it("should read what is pressed on a US keyboard", () => {
      expect(read(press("z", "KeyZ", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+z");
      expect(read(press("Z", "KeyZ", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+shift+z");
      expect(read(press("a", "KeyA", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+a");
      expect(read(press("+", "Equal", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+plus");
      expect(read(press("=", "Equal", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+=");
      expect(read(press("-", "Minus", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
      expect(read(press("?", "Slash", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("1", "Digit1"), EPlatform.OTHER)).toBe("1");
      expect(read(press("!", "Digit1", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+1");
      expect(read(press("ArrowLeft", "ArrowLeft", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+arrowleft");
    });

    it("should read what is pressed on a US keyboard on Apple's platforms", () => {
      expect(read(press("z", "KeyZ", { metaKey: true }), EPlatform.APPLE)).toBe("mod+z");
      expect(read(press("z", "KeyZ", { metaKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("mod+shift+z");
      expect(read(press("a", "KeyA", { metaKey: true }), EPlatform.APPLE)).toBe("mod+a");
      expect(read(press("+", "Equal", { metaKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("mod+plus");
      expect(read(press("=", "Equal", { metaKey: true }), EPlatform.APPLE)).toBe("mod+=");
      expect(read(press("-", "Minus", { metaKey: true }), EPlatform.APPLE)).toBe("mod+-");
      expect(read(press("?", "Slash", { shiftKey: true }), EPlatform.APPLE)).toBe("?");
      expect(read(press("¡", "Digit1", { altKey: true }), EPlatform.APPLE)).toBe("alt+1");
      expect(read(press("å", "KeyA", { altKey: true }), EPlatform.APPLE)).toBe("alt+a");
      expect(read(press("ArrowLeft", "ArrowLeft", { altKey: true, shiftKey: true }), EPlatform.APPLE)).toBe("alt+shift+arrowleft");
    });

    it("should read what is pressed on a French keyboard", () => {
      expect(read(press("z", "KeyW", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+z");
      expect(read(press("Z", "KeyW", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+shift+z");
      expect(read(press("a", "KeyQ", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+a");
      expect(read(press("+", "Equal", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+plus");
      expect(read(press("=", "Equal", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+=");
      expect(read(press("-", "Digit6", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
      expect(read(press("?", "KeyM", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("&", "Digit1"), EPlatform.OTHER)).toBe("1");
      expect(read(press("1", "Digit1", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+1");
      expect(read(press("ArrowLeft", "ArrowLeft", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+arrowleft");
    });

    it("should read what is pressed on a German keyboard", () => {
      expect(read(press("z", "KeyY", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+z");
      expect(read(press("Z", "KeyY", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+shift+z");
      expect(read(press("y", "KeyZ", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+y");
      expect(read(press("a", "KeyA", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+a");
      expect(read(press("+", "BracketRight", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+plus");
      expect(read(press("=", "Digit0", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+shift+0");
      expect(read(press("-", "Slash", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
      expect(read(press("?", "Minus", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("1", "Digit1"), EPlatform.OTHER)).toBe("1");
      expect(read(press("!", "Digit1", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+1");
      expect(read(press("ArrowLeft", "ArrowLeft", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+arrowleft");
    });

    it("should read what is pressed on a Russian keyboard", () => {
      expect(read(press("я", "KeyZ", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+z");
      expect(read(press("Я", "KeyZ", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+shift+z");
      expect(read(press("ф", "KeyA", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+a");
      expect(read(press("+", "Equal", { ctrlKey: true, shiftKey: true }), EPlatform.OTHER)).toBe("mod+plus");
      expect(read(press("=", "Equal", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+=");
      expect(read(press("-", "Minus", { ctrlKey: true }), EPlatform.OTHER)).toBe("mod+-");
      expect(read(press("?", "Digit7", { shiftKey: true }), EPlatform.OTHER)).toBe("?");
      expect(read(press("1", "Digit1"), EPlatform.OTHER)).toBe("1");
      expect(read(press("!", "Digit1", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+1");
      expect(read(press("ArrowLeft", "ArrowLeft", { shiftKey: true }), EPlatform.OTHER)).toBe("shift+arrowleft");
    });
  });

  it("should change nothing of the press it reads", () => {
    const keyPress = Object.freeze(press("Z", "KeyZ", { shiftKey: true, ctrlKey: true }));

    expect(read(keyPress, EPlatform.OTHER)).toBe("mod+shift+z");
    expect(keyPress).toEqual({ key: "Z", code: "KeyZ", ctrlKey: true, metaKey: false, shiftKey: true, altKey: false });
  });

  it("should read a browser's keyboard event, which tells more than a press needs to", () => {
    const event = { ...press("z", "KeyZ", { ctrlKey: true }), repeat: true, location: 0, isComposing: false, type: "keydown" };

    expect(read(event, EPlatform.OTHER)).toBe("mod+z");
  });
});
