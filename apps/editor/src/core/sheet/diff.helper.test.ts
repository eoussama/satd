import { applySheetChanges } from "@satd/dsl";
import { describe, expect, it } from "vitest";

import { applyChange, createDraw, drawChange, WRITTEN_SHEET } from "../../test/sheet.ts";
import { findChange, findChanges } from "./diff.helper.ts";



describe("what two texts differ in", () => {
  it("should be as little as one change can be", () => {
    expect(findChange("position: 8 4;", "position: 12 4;")).toEqual({ start: 10, end: 11, text: "12" });
    expect(findChange("aa", "aaa")).toEqual({ start: 2, end: 2, text: "a" });
    expect(findChange("aba", "a")).toEqual({ start: 1, end: 3, text: "" });
    expect(findChange("a", "a")).toBeNull();
  });

  it("should be told line by line where the lines are as many", () => {
    expect(findChanges("a 1\nb 1\nc 1\n", "a 2\nb 1\nc 3\n")).toEqual([{ start: 2, end: 3, text: "2" }, { start: 10, end: 11, text: "3" }]);
    expect(findChanges("a", "a")).toEqual([]);
  });

  it("should be whole lines where some are put in or taken out, each with the break before it, but for the first of the text", () => {
    expect(findChanges("a\nb\n", "a\nx\nb\n")).toEqual([{ start: 1, end: 1, text: "\nx" }]);
    expect(findChanges("a\nx\nb\n", "a\nb\n")).toEqual([{ start: 1, end: 3, text: "" }]);
    expect(findChanges("a\nb\n", "x\na\nb\n")).toEqual([{ start: 0, end: 0, text: "x\n" }]);
    expect(findChanges("a\nb", "a\nb\nx")).toEqual([{ start: 3, end: 3, text: "\nx" }]);
    expect(findChanges("\na\n", "x\na\n")).toEqual([{ start: 0, end: 0, text: "x" }]);
  });

  it("should leave alone what lies between the lines that are put in, taken out and changed, however many there are of each", () => {
    expect(findChanges("p {\n  text: 1;\n}\nq {\n  text: 1;\n}\n", "p {\n  own: 1;\n  text: 1;\n}\nq {\n  own: 1;\n  text: 1;\n}\n")).toEqual([{ start: 3, end: 3, text: "\n  own: 1;" }, { start: 20, end: 20, text: "\n  own: 1;" }]);
    // One is put in and another taken out, so that there are as many as before.
    expect(findChanges("a\nb\nc\nd\n", "x\na\nb\nc\n")).toEqual([{ start: 0, end: 0, text: "x\n" }, { start: 5, end: 7, text: "" }]);
    // What is of the same property is the same line with another value, whatever is put in beside it.
    expect(findChanges("part: 1;\ntext: 1;\n", "part: 1;\nown: 1;\ntext: 2;\n")).toEqual([{ start: 8, end: 8, text: "\nown: 1;" }, { start: 15, end: 16, text: "2" }]);
  });

  it("should be only what is put into a line where that has line breaks of its own", () => {
    expect(findChanges("a: 1; b {\n}\nc: 1;\n", "a: 1;\nx: 1; b {\n}\nc: 2;\n")).toEqual([{ start: 5, end: 5, text: "\nx: 1;" }, { start: 15, end: 16, text: "2" }]);
    expect(findChanges("a: 1;\nx: 1; b {\n", "a: 1; b {\n")).toEqual([{ start: 5, end: 11, text: "" }]);
  });

  it("should be told of as one stretch where so much differs that to tell it apart would take long", () => {
    const [before, after] = ["a", "b"].map(letter => Array.from({ length: 1200 }, (_, index) => `${letter}${index}`));

    expect(findChanges(`${before!.join("\n")}\n`, `${after!.join("\n")}\nc\n`)).toHaveLength(1);
  });

  it("should give the one text from the other, whatever became of it", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const draw = createDraw(seed);
      const after = Array.from({ length: 1 + draw.below(5) }).reduce((text: string) => applyChange(text, drawChange(draw, text)), WRITTEN_SHEET);

      expect(applySheetChanges(WRITTEN_SHEET, findChanges(WRITTEN_SHEET, after)), `seed ${seed}`).toBe(after);
      expect(applyChange(WRITTEN_SHEET, findChange(WRITTEN_SHEET, after) ?? { start: 0, end: 0, text: "" }), `seed ${seed}`).toBe(after);
    }
  });
});
