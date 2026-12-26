import { describe, expect, it } from "vitest";

import { JOINERS, ODD_SPACES, PLAIN_CHARACTERS, SILENT_CHARACTERS } from "../consts/character.const.ts";
import { toPlainCharacter, toPlainName, toPlainNumber, toPlainText } from "./plain.helper.ts";



/**
 * @description
 * What comes in, by where it comes from, and what is meant by it where something of the game or of Pawn is written
 */
const TABLE: Readonly<Record<string, ReadonlyArray<readonly [what: string, typed: string, meant: string]>>> = {
  "a Mac": [
    ["a space with Option held", "title\u00A0{", "title {"],
    ["curly quotes in place of straight ones", "\u201CSay \u2018hi\u2019\u201D, it\u2019s", "\"Say 'hi'\", it's"],
    ["the quotes of a French and of a German Mac", "\u00AB\u00A0Bonjour\u00A0\u00BB \u201EHallo\u201C", "\" Bonjour \" \"Hallo\""],
    ["a dash in place of two hyphens", "Los Santos \u2014 1992", "Los Santos -- 1992"],
    ["an ellipsis in place of three points", "Loading\u2026", "Loading..."],
    ["a letter and its accent in two pieces", "e\u0301te\u0301 n\u0303", "\u00E9t\u00E9 \u00F1"],
  ],
  "Windows": [
    ["the end of a line", "one\r\ntwo", "one\ntwo"],
    ["the mark at the start of a file", "\uFEFFtitle", "title"],
    ["an Alt code for a space that does not break", "a\u00A0b", "a b"],
    ["letters that are typed with AltGr", "za\u017C\u00F3\u0142\u0107 {[]}@#\\|~\u20AC", "za\u017C\u00F3\u0142\u0107 {[]}@#\\|~\u20AC"],
    ["the marks of Word", "2 \u2013 1 \u201Ca\u201D", "2 - 1 \"a\""],
  ],
  "Linux": [
    ["a space with AltGr held", "a\u00A0b", "a b"],
    ["the same on a French layout", "a\u202Fb", "a b"],
    ["an apostrophe of the Compose key", "it\u2019s", "it's"],
    ["full width signs of an input method", "\uFF5Bposition\uFF1A\u3000\uFF11\uFF10\uFF1B\uFF5D", "{position: 10;}"],
  ],
  "anywhere": [
    ["spaces of no width, and what joins letters", "a\u200Bb\u200Cc\u200Dd\u2060e\uFEFFf", "abcdef"],
    ["marks of direction", "\u200Ea\u200F\u202Ab\u202C\u2066c\u2069", "abc"],
    ["a soft hyphen", "Wel\u00ADcome", "Welcome"],
    ["the ends of lines of pages, and one of an old Mac", "a\u2028b\u2029c\rd", "a\nb\nc\nd"],
    ["a minus sign", "\u22125", "-5"],
    ["a tab", "a\tb", "a b"],
    ["two letters in one, as in a PDF", "of\uFB01ce \uFB02ag", "office flag"],
    ["a tilde of Word", "\u02DCr\u02DCRed", "~r~Red"],
    ["the accent that is typed for an apostrophe", "it\u00B4s", "it's"],
    ["control characters", "a\u0000\u001Bb\u0085c", "abc"],
  ],
};

describe("what is meant by a text that comes in", () => {
  for (const [from, rows] of Object.entries(TABLE)) {
    it.each(rows)(`should be plain, from ${from}: %s`, (_, typed, meant) => {
      expect(toPlainText(typed)).toBe(meant);
      expect(toPlainText(meant)).toBe(meant);
    });
  }

  it("should be of ASCII for every character of the list, or nothing, and stay so", () => {
    for (const [character, plain] of PLAIN_CHARACTERS) {
      expect(plain, character).toMatch(/^[\n\x20-\x7E]*$/);
      expect(character, character).toMatch(/^[^\n\x20-\x7E]$/);
      expect(toPlainText(toPlainText(character)), character).toBe(toPlainText(character));
    }

    expect(ODD_SPACES.every(character => toPlainCharacter(character) === " ")).toBe(true);
    expect([...SILENT_CHARACTERS, ...JOINERS].every(character => toPlainCharacter(character) === "")).toBe(true);
  });

  it("should know every space there is", () => {
    const spaces = Array.from({ length: 0x10000 }, (_, code) => String.fromCharCode(code)).filter(character => /\p{Zs}/u.test(character));

    expect(spaces.filter(character => character !== " " && toPlainCharacter(character) !== " ")).toEqual([]);
  });

  it("should leave what the game has, the bytes it has no letter for, and the letters of other languages as they are", () => {
    for (const text of ["", "~r~Hello ~n~World_", "\u00C0\u00E9\u00DF\u00F1\u00BF\u00A1", "\u{E0B0}\u{E0FF}", "\u041F\u0440\u0438\u0432\u0435\u0442", "\u0645\u0631\u062D\u0628\u0627", "\u2192 \u20AC \u{1F600}"]) {
      expect(toPlainText(text), text).toBe(text);
    }
  });
});

describe("what is meant by a name that is free to be anything", () => {
  it("should be on one line, with plain spaces and letters in one piece", () => {
    expect(toPlainName("\uFEFFE\u0301cran\u00A0:\u202Fmenu\t2\r\nb\u200B")).toBe("\u00C9cran : menu 2 b");
  });

  it("should keep its quotes, its dashes, and what joins the letters and the pictures of some languages", () => {
    for (const name of ["\u201CHUD\u201D \u2014 v2\u2026", "\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645", "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}", "\u2764\uFE0F"]) {
      expect(toPlainName(name)).toBe(name);
    }
  });
});

describe("what is meant by a number", () => {
  it("should have a minus for any dash, digits for those of other languages, and no space between its thousands", () => {
    expect(toPlainNumber("\u22125")).toBe("-5");
    expect(toPlainNumber("\u20145,5")).toBe("-5,5");
    expect(toPlainNumber("\uFF11\uFF12\uFF0E\uFF15")).toBe("12.5");
    expect(toPlainNumber("\u0661\u0662\u066B\u0665 \u06F3")).toBe("12.5 3");
    expect(toPlainNumber("1\u202F280")).toBe("1280");
    expect(toPlainNumber("1 280 000,5")).toBe("1280000,5");
    expect(toPlainNumber("12 34")).toBe("12 34");
    expect(toPlainNumber("\u00A00,5\u00A0")).toBe(" 0,5 ");
  });
});
