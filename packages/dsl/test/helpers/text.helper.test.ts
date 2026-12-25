import { describe, expect, it } from "vitest";

import { formatSheetText, readSheetText } from "../../src/helpers/text.helper.ts";



describe("readSheetText", () => {
  it("should read what stands between the quotes", () => {
    expect(readSheetText("\"Welcome\" rest", 0)).toEqual({ end: 9, value: "Welcome", closed: true, invalid: [] });
  });

  it("should start at the quote it is given", () => {
    expect(readSheetText("text: \"Hi\";", 6)).toEqual({ end: 10, value: "Hi", closed: true, invalid: [] });
  });

  it("should read an empty text", () => {
    expect(readSheetText("\"\"", 0)).toEqual({ end: 2, value: "", closed: true, invalid: [] });
  });

  it("should take tildes, dollars, slashes and braces as the characters they are", () => {
    expect(readSheetText("\"~r~Press ~k~~PED_SPRINT~ $x // { }\"", 0).value).toBe("~r~Press ~k~~PED_SPRINT~ $x // { }");
  });

  it("should take characters outside ASCII as they are", () => {
    expect(readSheetText("\"El Niño \uD83D\uDE00\"", 0).value).toBe("El Niño \uD83D\uDE00");
  });

  it("should read the five escapes of one letter", () => {
    expect(readSheetText(String.raw`"a\"b\\c\nd\re\tf"`, 0).value).toBe("a\"b\\c\nd\re\tf");
  });

  it("should read a code point in braces, with one to six digits in either case", () => {
    expect(readSheetText(String.raw`"\u{41}\u{e0B0}\u{1F600}\u{000041}"`, 0).value).toBe("A\uE0B0\uD83D\uDE00A");
  });

  it("should read half a surrogate pair as that one code unit", () => {
    const { value } = readSheetText(String.raw`"\u{D800}x\u{DFFF}"`, 0);

    expect(value).toHaveLength(3);
    expect(value.charCodeAt(0)).toBe(0xD800);
    expect(value.charCodeAt(2)).toBe(0xDFFF);
  });

  it("should make a pair of two halves written one after the other", () => {
    expect(readSheetText(String.raw`"\u{D83D}\u{DE00}"`, 0).value).toBe("\uD83D\uDE00");
  });

  it("should keep a backslash that escapes nothing, and tell where it stands with what follows it", () => {
    expect(readSheetText(String.raw`"C:\Users"`, 0)).toEqual({ end: 10, value: "C:\\Users", closed: true, invalid: [{ start: 3, end: 5 }] });
  });

  it("should take a code point past the last one, braces left open, a capital letter and other escapes of other languages for no escape", () => {
    for (const escape of [String.raw`\u{110000}`, String.raw`\u{}`, String.raw`\u{12`, String.raw`\u0041`, String.raw`\x41`, String.raw`\a`, String.raw`\'`, String.raw`\u{1234567}`, String.raw`\U{41}`, String.raw`\N`, String.raw`\T`]) {
      const { invalid, value } = readSheetText(`"${escape}"`, 0);

      expect(value, escape).toBe(escape);
      expect(invalid, escape).toEqual([{ start: 1, end: 3 }]);
    }
  });

  it("should end a text with no closing quote at the end of its line, with what was typed so far", () => {
    expect(readSheetText("\"Bank;\n  position: 1 2;", 0)).toEqual({ end: 6, value: "Bank;", closed: false, invalid: [] });
    expect(readSheetText("\"Bank\r\nnext", 0)).toEqual({ end: 5, value: "Bank", closed: false, invalid: [] });
    expect(readSheetText("\"Bank\rnext", 0).end).toBe(5);
  });

  it("should end a text with no closing quote at the end of the sheet", () => {
    expect(readSheetText("\"Bank", 0)).toEqual({ end: 5, value: "Bank", closed: false, invalid: [] });
    expect(readSheetText("\"", 0)).toEqual({ end: 1, value: "", closed: false, invalid: [] });
  });

  it("should tell a backslash at the end of a line alone", () => {
    expect(readSheetText("\"a\\\nb", 0)).toEqual({ end: 3, value: "a\\", closed: false, invalid: [{ start: 2, end: 3 }] });
    expect(readSheetText("\"a\\", 0)).toEqual({ end: 3, value: "a\\", closed: false, invalid: [{ start: 2, end: 3 }] });
  });

  it("should not take an escaped quote for the end of the text", () => {
    expect(readSheetText(String.raw`"a\"`, 0)).toEqual({ end: 4, value: "a\"", closed: false, invalid: [] });
  });
});

describe("formatSheetText", () => {
  it("should write a text between double quotes", () => {
    expect(formatSheetText("Welcome to San Andreas")).toBe("\"Welcome to San Andreas\"");
    expect(formatSheetText("")).toBe("\"\"");
  });

  it("should escape a quote and a backslash, and nothing else that can be seen", () => {
    expect(formatSheetText("say \"hi\" C:\\ ~r~ $ { } ' / * # @")).toBe(String.raw`"say \"hi\" C:\\ ~r~ $ { } ' / * # @"`);
  });

  it("should write a line feed, a carriage return and a tab as their letter", () => {
    expect(formatSheetText("a\nb\rc\td")).toBe(String.raw`"a\nb\rc\td"`);
  });

  it("should write every letter the game's fonts have as it is", () => {
    const letters = "ÀÁÂÄÆÇÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜßàáâäæçèéêëìíîïòóôöùúûüÑñ¿¡";

    expect(formatSheetText(letters)).toBe(`"${letters}"`);
  });

  it("should write the characters from U+0020 to U+007E and from U+00A1 to U+00FF as they are, without U+00AD", () => {
    for (let code = 0; code <= 0x17F; code++) {
      const character = String.fromCharCode(code);
      const isPlain = (code >= 0x20 && code <= 0x7E) || (code >= 0xA1 && code <= 0xFF && code !== 0xAD);
      const isShort = "\"\\\n\r\t".includes(character);

      if (!isShort) {
        expect(formatSheetText(character), `U+${code.toString(16)}`).toBe(isPlain ? `"${character}"` : `"\\u{${code.toString(16).toUpperCase()}}"`);
      }
    }
  });

  it("should write everything else as its code point, in upper case with no zero in front", () => {
    expect(formatSheetText("\u0000\u001F\u007F\u00A0\u00AD\u2028\uFEFF\uE0B0\uE0FF\u20AC")).toBe(String.raw`"\u{0}\u{1F}\u{7F}\u{A0}\u{AD}\u{2028}\u{FEFF}\u{E0B0}\u{E0FF}\u{20AC}"`);
  });

  it("should write a surrogate pair as one code point", () => {
    expect(formatSheetText("\uD83D\uDE00")).toBe(String.raw`"\u{1F600}"`);
  });

  it("should write half a pair that has no partner as that half", () => {
    expect(formatSheetText("\uD800")).toBe(String.raw`"\u{D800}"`);
    expect(formatSheetText("a\uDC00b\uD83D")).toBe(String.raw`"a\u{DC00}b\u{D83D}"`);
  });

  it("should read back as the same characters, whatever they are", () => {
    const texts = ["", "_", "~r~Sprint ~w~(~k~~PED_SPRINT~) \"El Niño\" C:\\", "\uD800", "\uDC00\uD800", "\uD83D\uDE00", "a\nb\r\nc\t", "\u0000\u007F\u00A0\u00AD", "\uE0B0\uE0FF", "\\u{41}", "\\", "\"", "\\\"", "Меню €", "// not a comment /* nor this */", "\uFEFF"];

    for (const text of texts) {
      const written = formatSheetText(text);

      expect(readSheetText(written, 0), written).toEqual({ end: written.length, value: text, closed: true, invalid: [] });
    }
  });

  it("should write nothing but characters that can be seen", () => {
    const written = formatSheetText(Array.from({ length: 0x3000 }, (_, code) => String.fromCharCode(code)).join(""));

    expect(written).toMatch(/^[\u0020-\u007E\u00A1-\u00AC\u00AE-\u00FF]*$/);
  });
});
