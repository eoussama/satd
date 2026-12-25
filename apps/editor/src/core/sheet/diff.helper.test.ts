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
    expect(findChanges("a\nb\n", "a\nx\nb\n")).toEqual([{ start: 2, end: 2, text: "x\n" }]);
    expect(findChanges("a", "a")).toEqual([]);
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
