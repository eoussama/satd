import { describe, expect, it } from "vitest";

import { MAX_COMMENT_LENGTH } from "../../src/consts/export.const.ts";
import { EAccentStyle } from "../../src/enums/accent-style.enum.ts";
import { createHeadings, writeComment } from "../../src/helpers/comment.helper.ts";
import { encodeCp1252 } from "../../src/helpers/encoding.helper.ts";



describe("writeComment", () => {
  it("should write a text as it is, on a line of its own", () => {
    expect(writeComment("Buttons, right / 2", EAccentStyle.ESCAPED)).toBe("// Buttons, right / 2");
    expect(writeComment("Menü 菜单 😀", EAccentStyle.ESCAPED)).toBe("// Menü 菜单 😀");
  });

  it("should stay on that line, with a space for whatever ends one and for what has no look of its own", () => {
    expect(writeComment(" a\r\nb\u2028c\u0085d\0e\t\tf ", EAccentStyle.ESCAPED)).toBe("// a b c d e f");
    expect(writeComment("a\u202Eb\u200Bc\uD800d", EAccentStyle.ESCAPED)).toBe("// a b c d");
  });

  it("should not end in a backslash, which has the compiler take the next line with it", () => {
    expect(writeComment("path\\", EAccentStyle.ESCAPED)).toBe("// path");
    expect(writeComment("path\\ \\\\ ", EAccentStyle.ESCAPED)).toBe("// path");
    expect(writeComment("a\\b", EAccentStyle.ESCAPED)).toBe("// a\\b");
  });

  it("should write nothing for a text there is nothing to write of", () => {
    for (const text of ["", "  ", "\n", "\\", "\u200B"]) {
      expect(writeComment(text, EAccentStyle.ESCAPED)).toBeNull();
    }
  });

  it("should cut a text that is longer than a comment, between two characters", () => {
    expect(writeComment("x".repeat(MAX_COMMENT_LENGTH), EAccentStyle.ESCAPED)).toBe(`// ${"x".repeat(MAX_COMMENT_LENGTH)}`);
    expect(writeComment("😀".repeat(MAX_COMMENT_LENGTH + 1), EAccentStyle.ESCAPED)).toBe(`// ${"😀".repeat(MAX_COMMENT_LENGTH - 3)}...`);
  });

  it("should have only what Windows-1252 has where the code is a file of it", () => {
    const comment = writeComment("Menü 菜 😀 €", EAccentStyle.RAW);

    expect(comment).toBe("// Menü ? ? €");
    expect(encodeCp1252(comment ?? "")[0]).toBeNull();
  });
});

describe("createHeadings", () => {
  const groups = [{ id: "a", name: "Window", group: null }, { id: "b", name: "", group: "a" }, { id: "c", name: "Buttons", group: "b" }];

  it("should give the names of the groups around, the outermost first, without those of groups nobody named", () => {
    const toHeadings = createHeadings({ accents: EAccentStyle.ESCAPED, comments: true, groups });

    expect(toHeadings("c")).toEqual([{ lines: ["// Window"] }, { lines: ["// Buttons"] }]);
    expect(toHeadings("b")).toEqual([{ lines: ["// Window"] }]);
    expect(toHeadings("b")[0]).toBe(toHeadings("c")[0]);
  });

  it("should give none for what is in no group or in one that is not there, and none while comments are off", () => {
    const toHeadings = createHeadings({ accents: EAccentStyle.ESCAPED, comments: true, groups });

    expect(toHeadings(null)).toEqual([]);
    expect(toHeadings("gone")).toEqual([]);
    expect(createHeadings({ accents: EAccentStyle.ESCAPED, comments: false, groups })("c")).toEqual([]);
  });
});
