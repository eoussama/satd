import { describe, expect, it } from "vitest";

import { findLineEnd, findLineStart, findPreviousLine, getIndent, getIndentUnit, getLineEnding, isBlank, skipLineEnding } from "../../src/helpers/line.helper.ts";



/**
 * @description
 * Three lines that end in the three ways a line can end, and a fourth that does not end
 */
const TEXT = "one\ntwo\r\nthree\rfour";

describe("findLineEnd", () => {
  it("should find the end of the line a place is on, before what ends it", () => {
    expect(findLineEnd(TEXT, 0)).toBe(3);
    expect(findLineEnd(TEXT, 2)).toBe(3);
    expect(findLineEnd(TEXT, 4)).toBe(7);
    expect(findLineEnd(TEXT, 9)).toBe(14);
  });

  it("should stay where it is at the end of a line", () => {
    expect(findLineEnd(TEXT, 3)).toBe(3);
  });

  it("should find the end of the text on the last line", () => {
    expect(findLineEnd(TEXT, 16)).toBe(TEXT.length);
    expect(findLineEnd("", 0)).toBe(0);
  });
});

describe("findLineStart", () => {
  it("should find the start of the line a place is on", () => {
    expect(findLineStart(TEXT, 2)).toBe(0);
    expect(findLineStart(TEXT, 6)).toBe(4);
    expect(findLineStart(TEXT, 12)).toBe(9);
    expect(findLineStart(TEXT, 17)).toBe(15);
  });

  it("should stay where it is at the start of a line", () => {
    expect(findLineStart(TEXT, 0)).toBe(0);
    expect(findLineStart(TEXT, 4)).toBe(4);
    expect(findLineStart(TEXT, 9)).toBe(9);
    expect(findLineStart(TEXT, 15)).toBe(15);
  });

  it("should take the end of a line for a place on that line", () => {
    expect(findLineStart(TEXT, 3)).toBe(0);
    expect(findLineStart(TEXT, 7)).toBe(4);
  });

  it("should find the start of a first line that holds nothing", () => {
    expect(findLineStart("\none", 0)).toBe(0);
    expect(findLineStart("\r\none", 0)).toBe(0);
    expect(findLineStart("\none", 1)).toBe(1);
  });

  it("should look no further back than the line, in a text of 200,000 lines that all end the same way", () => {
    const text = "one\n".repeat(200000);
    let sum = 0;

    for (let line = 0; line < 200000; line++) {
      sum += findLineStart(text, line * 4 + 3) - line * 4;
    }

    expect(sum).toBe(0);
  });
});

describe("findPreviousLine", () => {
  it("should find the line before a line, without what ends it", () => {
    expect(findPreviousLine(TEXT, 4)).toEqual({ start: 0, end: 3 });
    expect(findPreviousLine(TEXT, 9)).toEqual({ start: 4, end: 7 });
    expect(findPreviousLine(TEXT, 15)).toEqual({ start: 9, end: 14 });
  });

  it("should find nothing before the first line", () => {
    expect(findPreviousLine(TEXT, 0)).toBeNull();
  });

  it("should find an empty line", () => {
    expect(findPreviousLine("a\n\nb", 3)).toEqual({ start: 2, end: 2 });
    expect(findPreviousLine("a\r\n\r\nb", 5)).toEqual({ start: 3, end: 3 });
  });
});

describe("skipLineEnding", () => {
  it("should step over a line feed, a carriage return and a line feed, and a lone carriage return", () => {
    expect(skipLineEnding(TEXT, 3)).toBe(4);
    expect(skipLineEnding(TEXT, 7)).toBe(9);
    expect(skipLineEnding(TEXT, 14)).toBe(15);
  });

  it("should stay where no line ends", () => {
    expect(skipLineEnding(TEXT, 1)).toBe(1);
    expect(skipLineEnding(TEXT, TEXT.length)).toBe(TEXT.length);
  });
});

describe("isBlank", () => {
  it("should be true of nothing, and of spaces and tabs", () => {
    expect(isBlank("")).toBe(true);
    expect(isBlank("  \t ")).toBe(true);
  });

  it("should be false of anything else", () => {
    expect(isBlank(" a ")).toBe(false);
    expect(isBlank("//")).toBe(false);
    expect(isBlank("\u00A0")).toBe(false);
  });
});

describe("getLineEnding", () => {
  it("should tell how the first line of a text ends", () => {
    expect(getLineEnding("a\nb\r\nc")).toBe("\n");
    expect(getLineEnding("a\r\nb\nc")).toBe("\r\n");
    expect(getLineEnding("a\rb")).toBe("\r");
  });

  it("should be a line feed for a text of one line", () => {
    expect(getLineEnding("a { }")).toBe("\n");
    expect(getLineEnding("")).toBe("\n");
  });
});

describe("getIndent", () => {
  it("should give the blanks a line starts with, from any place on it", () => {
    const text = "a {\n    text: \"x\";\n\ttab\n}";

    expect(getIndent(text, 0)).toBe("");
    expect(getIndent(text, 8)).toBe("    ");
    expect(getIndent(text, 15)).toBe("    ");
    expect(getIndent(text, 21)).toBe("\t");
    expect(getIndent(text, text.length)).toBe("");
  });

  it("should give the whole of a line that is blank", () => {
    expect(getIndent("a\n   \nb", 3)).toBe("   ");
  });
});

describe("getIndentUnit", () => {
  it("should give the blanks of the first line that is indented", () => {
    expect(getIndentUnit("a {\n    text: \"x\";\n        deep\n}")).toBe("    ");
    expect(getIndentUnit("a {\n\ttext: \"x\";\n}")).toBe("\t");
  });

  it("should pass over a line that holds nothing but blanks", () => {
    expect(getIndentUnit("a {\n      \n  text: \"x\";\n}")).toBe("  ");
  });

  it("should be two spaces for a text that indents nothing", () => {
    expect(getIndentUnit("a { }\nb { }")).toBe("  ");
    expect(getIndentUnit("")).toBe("  ");
  });
});
