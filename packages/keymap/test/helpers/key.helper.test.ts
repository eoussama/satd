import { describe, expect, it } from "vitest";

import { ENamedKey } from "../../src/enums/named-key.enum.ts";
import { isKey, isNamedKey, isSymbolKey } from "../../src/helpers/key.helper.ts";



/**
 * @description
 * Every symbol ASCII has, + included
 */
const ASCII_SYMBOLS = [..."!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"];

describe("isNamedKey", () => {
  it("should return true for every named key", () => {
    for (const key of Object.values(ENamedKey)) {
      expect(isNamedKey(key)).toBe(true);
    }
  });

  it("should return false for a key that is written as what it types", () => {
    for (const key of ["a", "1", "f1", "?", "-", "+", " "]) {
      expect(isNamedKey(key)).toBe(false);
    }
  });

  it("should return false for a name in any case but lower", () => {
    for (const key of ["Enter", "SPACE", "ArrowUp", "ARROW_UP"]) {
      expect(isNamedKey(key)).toBe(false);
    }
  });

  it("should return false for a name browsers have that a shortcut does not, and for nothing", () => {
    for (const key of ["insert", "minus", "esc", "return", "up", ""]) {
      expect(isNamedKey(key)).toBe(false);
    }
  });
});

describe("isSymbolKey", () => {
  it("should return true for every symbol of ASCII but +", () => {
    for (const symbol of ASCII_SYMBOLS.filter(symbol => symbol !== "+")) {
      expect(isSymbolKey(symbol)).toBe(true);
    }
  });

  it("should return true for plus, the symbol that has a name", () => {
    expect(isSymbolKey("plus")).toBe(true);
  });

  it("should return false for +, which a shortcut does not write as itself", () => {
    expect(isSymbolKey("+")).toBe(false);
  });

  it("should return false for letters, digits and function keys", () => {
    for (const key of ["a", "z", "0", "9", "f1", "f24"]) {
      expect(isSymbolKey(key)).toBe(false);
    }
  });

  it("should return false for every named key but plus", () => {
    for (const key of Object.values(ENamedKey).filter(key => key !== ENamedKey.PLUS)) {
      expect(isSymbolKey(key)).toBe(false);
    }
  });

  it("should return false for a symbol ASCII does not have", () => {
    for (const key of ["§", "°", "€", "÷", "–"]) {
      expect(isSymbolKey(key)).toBe(false);
    }
  });

  it("should return false for nothing, and for more than one symbol", () => {
    expect(isSymbolKey("")).toBe(false);
    expect(isSymbolKey("?!")).toBe(false);
    expect(isSymbolKey("()")).toBe(false);
  });
});

describe("isKey", () => {
  it("should return true for every letter from a to z, in lower case", () => {
    for (const letter of "abcdefghijklmnopqrstuvwxyz") {
      expect(isKey(letter)).toBe(true);
    }
  });

  it("should return true for every digit", () => {
    for (const digit of "0123456789") {
      expect(isKey(digit)).toBe(true);
    }
  });

  it("should return true for f1 to f24", () => {
    for (let number = 1; number <= 24; number++) {
      expect(isKey(`f${number}`)).toBe(true);
    }
  });

  it("should return true for every named key", () => {
    for (const key of Object.values(ENamedKey)) {
      expect(isKey(key)).toBe(true);
    }
  });

  it("should return true for every symbol of ASCII but +", () => {
    for (const symbol of ASCII_SYMBOLS.filter(symbol => symbol !== "+")) {
      expect(isKey(symbol)).toBe(true);
    }
  });

  it("should return false for +, which is written plus", () => {
    expect(isKey("+")).toBe(false);
  });

  it("should return false for a letter in upper case, or for a name in any case but lower", () => {
    for (const text of ["A", "Z", "F1", "Enter", "SPACE", "ArrowUp"]) {
      expect(isKey(text)).toBe(false);
    }
  });

  it("should return false for a function key browsers have no name for", () => {
    for (const text of ["f0", "f25", "f30", "f100", "f01", "f1.5", "f-1", "ff1"]) {
      expect(isKey(text)).toBe(false);
    }
  });

  it("should return false for a letter or a digit that is not one of ASCII", () => {
    for (const text of ["é", "ö", "ß", "я", "ب", "١", "²"]) {
      expect(isKey(text)).toBe(false);
    }
  });

  it("should return false for a space, which is written space", () => {
    expect(isKey(" ")).toBe(false);
  });

  it("should return false for a modifier, which is not a key", () => {
    for (const text of ["mod", "alt", "shift", "ctrl", "meta"]) {
      expect(isKey(text)).toBe(false);
    }
  });

  it("should return false for a name browsers have that a shortcut does not", () => {
    for (const text of ["insert", "capslock", "contextmenu", "dead", "process", "unidentified", "minus", "esc", "up"]) {
      expect(isKey(text)).toBe(false);
    }
  });

  it("should return false for nothing, for more than one key and for a key with something around it", () => {
    for (const text of ["", "ab", "a b", " a", "a ", "12", "enter enter", "a\n"]) {
      expect(isKey(text)).toBe(false);
    }
  });
});
