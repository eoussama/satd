import { describe, expect, it } from "vitest";

import { cleanLine, readLines, scanLine, scanValues } from "../../src/helpers/line.helper.ts";
import { join, toText } from "../builders/bytes.builder.ts";



/**
 * @description
 * Make a text into the bytes of a file
 *
 * @param text - The text, of characters up to U+00FF
 * @returns The bytes
 */
function toFile(text: string): Uint8Array {
  return Uint8Array.from(toText(text));
}

describe("readLines", () => {
  it("should take each line up to its line feed, with its number", () => {
    expect(readLines(toFile("objs\n400, landstal\nend\n"), 511)).toEqual([
      { number: 1, text: "objs" },
      { number: 2, text: "400, landstal" },
      { number: 3, text: "end" },
    ]);
  });

  it("should take a last line that no line feed ends", () => {
    expect(readLines(toFile("cars\nend"), 511)).toEqual([{ number: 1, text: "cars" }, { number: 2, text: "end" }]);
  });

  it("should keep a carriage return, which is for the reader of the line to deal with", () => {
    expect(readLines(toFile("a\r\nb\r\n"), 511)).toEqual([{ number: 1, text: "a\r" }, { number: 2, text: "b\r" }]);
  });

  it("should give empty lines their numbers too", () => {
    expect(readLines(toFile("\n\nx\n\n"), 511)).toEqual([
      { number: 1, text: "" },
      { number: 2, text: "" },
      { number: 3, text: "x" },
      { number: 4, text: "" },
    ]);
  });

  it("should give no lines for an empty file", () => {
    expect(readLines(new Uint8Array(0), 511)).toEqual([]);
  });

  it("should take a line longer than the game reads at once in pieces, which all have its number", () => {
    const lines = readLines(toFile(`${"a".repeat(8)}bcd\nnext\n`), 4);

    expect(lines).toEqual([
      { number: 1, text: "aaaa" },
      { number: 1, text: "aaaa" },
      { number: 1, text: "bcd" },
      { number: 2, text: "next" },
      { number: 2, text: "" },
    ]);
  });

  it("should read a byte at once at the least, whatever it is told to read at once", () => {
    for (const limit of [1, 0, -5]) {
      expect(readLines(toFile("ab\nc"), limit)).toEqual([
        { number: 1, text: "a" },
        { number: 1, text: "b" },
        { number: 1, text: "" },
        { number: 2, text: "c" },
      ]);
    }
  });

  it("should end a piece on a line feed that is the last byte it can hold", () => {
    expect(readLines(toFile("abc\nde\n"), 4)).toEqual([{ number: 1, text: "abc" }, { number: 2, text: "de" }]);
    expect(readLines(toFile("abcd\ne"), 4)).toEqual([{ number: 1, text: "abcd" }, { number: 1, text: "" }, { number: 2, text: "e" }]);
  });

  it("should stop a line at a zero byte, as it stops for the game, and go on with the next line", () => {
    expect(readLines(join(toText("seen"), [0], toText("hidden\nnext")), 511)).toEqual([{ number: 1, text: "seen" }, { number: 2, text: "next" }]);
  });

  it("should take each byte as one character, whatever its value", () => {
    expect(readLines(Uint8Array.from([0xE9, 0x09, 0xFF, 0x0A]), 511)).toEqual([{ number: 1, text: "\u00E9\t\u00FF" }]);
  });

  it("should read from bytes that are a view on a longer buffer", () => {
    expect(readLines(toFile("xxa\nb").subarray(2), 511)).toEqual([{ number: 1, text: "a" }, { number: 2, text: "b" }]);
  });
});

describe("cleanLine", () => {
  it("should make every comma a space", () => {
    expect(cleanLine("400, landstal, landstal")).toBe("400  landstal  landstal");
  });

  it("should make every character below a space a space", () => {
    expect(cleanLine("a\tb\rc\u0001d\u001Fe")).toBe("a b c d e");
  });

  it("should make every character above 127 a space, since the game compares bytes as signed numbers", () => {
    expect(cleanLine("a\u0080b\u00E9c\u00FFd")).toBe("a b c d");
    expect(cleanLine("a\u007Fb")).toBe("a\u007Fb");
  });

  it("should drop what comes before the first character it keeps", () => {
    expect(cleanLine("  \t, 400")).toBe("400");
    expect(cleanLine("\u00A0\u00FF# a comment")).toBe("# a comment");
  });

  it("should keep the spaces that end a line", () => {
    expect(cleanLine("end\r")).toBe("end ");
  });

  it("should make a line of nothing it keeps an empty one", () => {
    expect(cleanLine("")).toBe("");
    expect(cleanLine(" ,\t\r")).toBe("");
  });
});

describe("scanValues", () => {
  it("should read whole numbers, texts and floats in the order of the format", () => {
    expect(scanValues("400 landstal landstal 100.5 -3", "dssfd")).toEqual([400, "landstal", "landstal", 100.5, -3]);
  });

  it("should skip any white space before a value, and none is needed between two values that cannot be told apart otherwise", () => {
    expect(scanValues("   7\t\t8 \r\n 9", "ddd")).toEqual([7, 8, 9]);
    expect(scanValues("12-5+3", "ddd")).toEqual([12, -5, 3]);
  });

  it("should stop at the first value that is not there, and give the ones before it", () => {
    expect(scanValues("400 landstal", "dssfd")).toEqual([400, "landstal"]);
    expect(scanValues("landstal 400", "ds")).toEqual([]);
    expect(scanValues("", "d")).toEqual([]);
    expect(scanValues("   ", "s")).toEqual([]);
  });

  it("should end a whole number at the first character that is not a digit, and go on from there", () => {
    expect(scanValues("77.93 96", "ddd")).toEqual([77]);
    expect(scanValues("77.93 96", "dfd")).toEqual([77, Math.fround(0.93), 96]);
    expect(scanValues("12abc", "ds")).toEqual([12, "abc"]);
  });

  it("should read a whole number with a sign, and not a sign alone", () => {
    expect(scanValues("+5 -6 - 7", "ddd")).toEqual([5, -6]);
  });

  it("should keep a whole number in 32 bits, as the game does", () => {
    expect(scanValues("2147483647 2147483648 -2147483649", "ddd")).toEqual([2147483647, -2147483648, 2147483647]);
  });

  it("should read a float as one of 32 bits, with or without a point or an exponent", () => {
    expect(scanValues("0.768 300 .5 5. -1.5e2 2E-1", "ffffff")).toEqual([Math.fround(0.768), 300, 0.5, 5, -150, Math.fround(0.2)]);
  });

  it("should read a float up to an exponent that has no digits", () => {
    expect(scanValues("1e x", "fs")).toEqual([1, "e"]);
  });

  it("should read a whole number in hexadecimal, with or without its prefix, in either case", () => {
    expect(scanValues("2ff0 0x1F 0XaB ff", "xxxx")).toEqual([0x2FF0, 0x1F, 0xAB, 0xFF]);
    expect(scanValues("ffffffff -1", "xx")).toEqual([0xFFFFFFFF, 0xFFFFFFFF]);
    expect(scanValues("0xg", "xs")).toEqual([0, "xg"]);
  });

  it("should read a text up to the next white space, whatever it holds", () => {
    expect(scanValues("null\tDATA\\MAPS\\x.ide #5", "sss")).toEqual(["null", "DATA\\MAPS\\x.ide", "#5"]);
  });

  it("should take a space the game does not for part of a text", () => {
    expect(scanValues("a\u00A0b c", "ss")).toEqual(["a\u00A0b", "c"]);
  });

  it("should read nothing from a letter that is no conversion", () => {
    expect(scanValues("1 2 3", "dqd")).toEqual([1]);
  });
});

describe("scanLine", () => {
  it("should give every value of a format when the line holds them all", () => {
    expect(scanLine("411 infernus", "ds")).toEqual([411, "infernus"]);
    expect(scanLine("411, infernus", "ds")).toEqual([411, ","]);
    expect(scanLine("411 infernus infernus car", "ds")).toEqual([411, "infernus"]);
  });

  it("should give nothing when the line holds fewer values than the format asks for", () => {
    expect(scanLine("411 infernus", "dsd")).toBeNull();
    expect(scanLine("", "d")).toBeNull();
    expect(scanLine("x", "f")).toBeNull();
  });

  it("should give no values for a format of none", () => {
    expect(scanLine("anything", "")).toEqual([]);
  });

  it("should type each value by its letter", () => {
    const [id, name, distance, rules] = scanLine("411 infernus 0.7 2ff0", "dsfx") ?? [0, "", 0, 0];

    expect(id + 1).toBe(412);
    expect(name.toUpperCase()).toBe("INFERNUS");
    expect(distance.toFixed(1)).toBe("0.7");
    expect(rules.toString(16)).toBe("2ff0");
  });
});
