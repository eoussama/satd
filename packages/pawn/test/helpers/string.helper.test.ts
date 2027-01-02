import { describe, expect, it } from "vitest";

import { EAccentStyle } from "../../src/enums/accent-style.enum.ts";
import { formatString, parseCharacter, parseString, skipJoinedLine } from "../../src/helpers/string.helper.ts";



/**
 * @description
 * Turn a plain text into its ASCII bytes
 *
 * @param text - The text, of ASCII characters only
 * @returns One byte for each character
 */
function ascii(text: string): Array<number> {
  return Array.from(text, character => character.charCodeAt(0));
}

describe("formatString", () => {
  it("should write plain bytes between quotes", () => {
    expect(formatString(ascii("Score"))).toBe("\"Score\"");
    expect(formatString(ascii("~r~HP: ~w~100"))).toBe("\"~r~HP: ~w~100\"");
    expect(formatString([])).toBe("\"\"");
  });

  it("should escape a quote and a backslash", () => {
    expect(formatString(ascii("say \"hi\""))).toBe("\"say \\\"hi\\\"\"");
    expect(formatString(ascii("a\\b"))).toBe("\"a\\\\b\"");
    expect(formatString(ascii("\\\""))).toBe("\"\\\\\\\"\"");
  });

  it("should leave a single quote and a percent sign alone", () => {
    expect(formatString(ascii("it's 50%"))).toBe("\"it's 50%\"");
  });

  it("should write a percent sign twice where format arguments apply", () => {
    expect(formatString(ascii("50% of %d"), { format: true })).toBe("\"50%% of %%d\"");
  });

  it("should write a byte above 127 as an escape with its semicolon", () => {
    expect(formatString([67, 97, 109, 105, 166, 110])).toBe("\"Cami\\xA6;n\"");
    expect(formatString([174, 53])).toBe("\"\\xAE;5\"");
    expect(formatString([128, 255])).toBe("\"\\x80;\\xFF;\"");
  });

  it("should write a byte above 127 as its Windows-1252 character when asked to", () => {
    expect(formatString([67, 97, 109, 105, 166, 110], { accents: EAccentStyle.RAW })).toBe("\"Cami¦n\"");
    expect(formatString([158, 174, 128], { accents: EAccentStyle.RAW })).toBe("\"ž®€\"");
    // Copied where a computer has Japanese letters, these two end in a backslash, which a quote behind it would be no end of a string with.
    expect(formatString([165, 151], { accents: EAccentStyle.RAW })).toBe("\"\\xA5;\\x97;\"");
  });

  it("should still escape the five bytes Windows-1252 has no character at", () => {
    expect(formatString([129, 141, 143, 144, 157], { accents: EAccentStyle.RAW })).toBe("\"\\x81;\\x8D;\\x8F;\\x90;\\x9D;\"");
  });

  it("should always escape a control byte and 127", () => {
    expect(formatString([9, 10, 127])).toBe("\"\\x09;\\x0A;\\x7F;\"");
    expect(formatString([9, 10, 127], { accents: EAccentStyle.RAW })).toBe("\"\\x09;\\x0A;\\x7F;\"");
  });

  it("should write the low 8 bits of what is not a byte", () => {
    expect(formatString([0x141, -1])).toBe("\"A\\xFF;\"");
  });
});

describe("skipJoinedLine", () => {
  it("should skip a backslash at the end of a line and the blanks the next line starts with", () => {
    expect(skipJoinedLine("ab\\\n  cd", 2)).toBe(6);
    expect(skipJoinedLine("ab\\\r\n\tcd", 2)).toBe(6);
    expect(skipJoinedLine("ab\\\rcd", 2)).toBe(4);
  });

  it("should skip the blanks between the backslash and the end of the line", () => {
    expect(skipJoinedLine("ab\\ \t\ncd", 2)).toBe(6);
  });

  it("should stay where it is when no line is joined there", () => {
    expect(skipJoinedLine("ab\\ncd", 2)).toBe(2);
    expect(skipJoinedLine("ab\ncd", 2)).toBe(2);
    expect(skipJoinedLine("ab\\", 2)).toBe(2);
    expect(skipJoinedLine("ab", 5)).toBe(5);
  });
});

describe("parseString", () => {
  it("should read a plain string as its bytes", () => {
    expect(parseString("\"Score\"")).toEqual(ascii("Score"));
    expect(parseString("\"\"")).toEqual([]);
    expect(parseString("\"it's 50%\"")).toEqual(ascii("it's 50%"));
  });

  it("should read the escapes of one letter", () => {
    expect(parseString("\"\\a\\b\\e\\f\\n\\r\\t\\v\"")).toEqual([7, 8, 27, 12, 10, 13, 9, 11]);
    expect(parseString("\"\\\\ \\\" \\' \\%\"")).toEqual(ascii("\\ \" ' %"));
  });

  it("should read an escape in hexadecimal, in either case, with or without its semicolon", () => {
    expect(parseString("\"\\xAE;\"")).toEqual([174]);
    expect(parseString("\"\\xae;n\"")).toEqual([174, 110]);
    expect(parseString("\"\\xAE n\"")).toEqual([174, 32, 110]);
  });

  it("should take every digit that follows into an escape, and keep the low 8 bits", () => {
    expect(parseString("\"\\xAE;5\"")).toEqual([174, 53]);
    expect(parseString("\"\\xAE5\"")).toEqual([0xE5]);
    expect(parseString("\"\\65;\\066\\1090\"")).toEqual([65, 66, 1090 & 0xFF]);
  });

  it("should read an escape in decimal", () => {
    expect(parseString("\"\\174;n\"")).toEqual([174, 110]);
    expect(parseString("\"a\\32b\"")).toEqual([97, 32, 98]);
  });

  it("should end a string at the first byte that is zero", () => {
    expect(parseString("\"ab\\0cd\"")).toEqual(ascii("ab"));
    expect(parseString("\"ab\\x;cd\"")).toEqual(ascii("ab"));
    expect(parseString("\"ab\\x100;cd\"")).toEqual(ascii("ab"));
  });

  it("should read a character above 127 as the byte an ANSI file holds for it", () => {
    expect(parseString("\"Cami¦n\"")).toEqual([67, 97, 109, 105, 166, 110]);
    expect(parseString("\"ž®€\"")).toEqual([158, 174, 128]);
    expect(parseString("\"\x81\x80\"")).toEqual([129, 128]);
  });

  it("should read nothing in a raw string as an escape", () => {
    expect(parseString("\\\"a\\nb\"")).toEqual(ascii("a\\nb"));
    expect(parseString("\\\"C:\\dir\\\"")).toEqual(ascii("C:\\dir\\"));
  });

  it("should read a packed string as the same bytes", () => {
    expect(parseString("!\"Score\"")).toEqual(ascii("Score"));
    expect(parseString("!\"\\xAE;\"")).toEqual([174]);
    expect(parseString("!\\\"a\\nb\"")).toEqual(ascii("a\\nb"));
    expect(parseString("\\!\"a\\nb\"")).toEqual(ascii("a\\nb"));
  });

  it("should join a string that goes on over a line", () => {
    expect(parseString("\"Hello \\\n    world\"")).toEqual(ascii("Hello world"));
    expect(parseString("\"\\\r\n\tab\\  \ncd\"")).toEqual(ascii("abcd"));
    expect(parseString("\\\"a\\\n  b\"")).toEqual(ascii("ab"));
  });

  it("should refuse a string with an escape the compiler does not have", () => {
    expect(parseString("\"a\\qb\"")).toBeNull();
    expect(parseString("\"a\\\"")).toBeNull();
    expect(parseString("\"a\\ b\"")).toBeNull();
  });

  it("should refuse a string with a character that gives no byte", () => {
    expect(parseString("\"Привет\"")).toBeNull();
    expect(parseString("\"a😀\"")).toBeNull();
    expect(parseString("\"Ā\"")).toBeNull();
  });

  it("should refuse what is not a whole string", () => {
    expect(parseString("")).toBeNull();
    expect(parseString("\"")).toBeNull();
    expect(parseString("\"abc")).toBeNull();
    expect(parseString("abc\"")).toBeNull();
    expect(parseString("'a'")).toBeNull();
    expect(parseString("!!\"a\"")).toBeNull();
    expect(parseString("x\"a\"")).toBeNull();
  });

  it("should give back the bytes a string was written from, in both styles", () => {
    const bytes = Array.from({ length: 255 }, (_, index) => index + 1);

    expect(parseString(formatString(bytes))).toEqual(bytes);
    expect(parseString(formatString(bytes, { accents: EAccentStyle.RAW }))).toEqual(bytes);
  });
});

describe("parseCharacter", () => {
  it("should read a character between single quotes as its number", () => {
    expect(parseCharacter("'A'")).toBe(65);
    expect(parseCharacter("' '")).toBe(32);
    expect(parseCharacter("'\"'")).toBe(34);
  });

  it("should read an escape", () => {
    expect(parseCharacter("'\\n'")).toBe(10);
    expect(parseCharacter("'\\''")).toBe(39);
    expect(parseCharacter("'\\\\'")).toBe(92);
    expect(parseCharacter("'\\x41;'")).toBe(65);
    expect(parseCharacter("'\\x141;'")).toBe(0x141);
  });

  it("should refuse what is not one character between single quotes", () => {
    expect(parseCharacter("''")).toBeNull();
    expect(parseCharacter("'ab'")).toBeNull();
    expect(parseCharacter("'\\q'")).toBeNull();
    expect(parseCharacter("\"a\"")).toBeNull();
    expect(parseCharacter("'a")).toBeNull();
    expect(parseCharacter("a")).toBeNull();
    expect(parseCharacter("")).toBeNull();
  });
});
