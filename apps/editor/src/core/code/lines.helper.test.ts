import { applySheetChanges } from "@satd/dsl";
import { createTextDraw } from "@satd/model";
import { EPawnTarget, exportPawn } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { createDraw } from "../../test/sheet.ts";
import { findLineChanges } from "./lines.helper.ts";



/**
 * @description
 * Read which lines of a text are held to be new or to differ
 *
 * @param before - The text as it was
 * @param after - The text as it is now
 * @returns The lines
 */
function touched(before: string, after: string): Array<string> {
  const lines = after.split("\n");

  return findLineChanges(before, after).lines.map(line => lines[line]!);
}

describe("what became of the lines of some code", () => {
  it("should be nothing when the code is the same", () => {
    expect(findLineChanges("a\nb\n", "a\nb\n")).toEqual({ changes: [], lines: [] });
  });

  it("should be the place a line differs in, and nothing of the rest of the line", () => {
    expect(findLineChanges("a(1, 2);\nb(1);\n", "a(1, 25);\nb(1);\n")).toEqual({ changes: [{ start: 6, end: 6, text: "5" }], lines: [0] });
  });

  it("should be the lines that are new or gone, wherever others are at the same time", () => {
    const before = "x = Create(1);\nColor(x, 1);\n\ny = Create(1);\nColor(y, 1);\nShadow(y, 1);\n\nz = Create(1);\n";
    const after = "x = Create(1);\nSize(x, 4);\nColor(x, 1);\n\ny = Create(9);\nColor(y, 1);\n\nz = Create(1);\nColor(z, 1);\n";

    expect(touched(before, after)).toEqual(["Size(x, 4);", "y = Create(9);", "Color(z, 1);"]);
    expect(findLineChanges(before, after).changes).toEqual([
      { start: 15, end: 15, text: "Size(x, 4);\n" },
      { start: 40, end: 41, text: "9" },
      { start: 57, end: 71, text: "" },
      { start: 87, end: 87, text: "Color(z, 1);\n" },
    ]);
  });

  it("should hold for code that starts from nothing, or that nothing is left of", () => {
    expect(applySheetChanges("", findLineChanges("", "a\nb\n").changes)).toBe("a\nb\n");
    expect(applySheetChanges("a\nb\n", findLineChanges("a\nb\n", "").changes)).toBe("");
    expect(applySheetChanges("a\nb", findLineChanges("a\nb", "a").changes)).toBe("a");
    expect(applySheetChanges("a", findLineChanges("a", "a\nb").changes)).toBe("a\nb");
  });

  it("should leave every line alone that the code for one server has in common with the code for the other", () => {
    const textdraws = Array.from({ length: 40 }, (_, index) => createTextDraw({ id: `${index}`, name: `td${index}`, outline: index % 2, color: index + 1, letterSize: { x: 0.3, y: 1 } }));
    const [before, after] = [EPawnTarget.OPEN_MP, EPawnTarget.SAMP].map(target => exportPawn(textdraws, { target }).code) as [string, string];
    const known = new Set(before.split("\n"));

    expect(touched(before, after)).toEqual(after.split("\n").filter(line => !known.has(line)));
  });

  it("should make the one code the other whatever is done to it, each change after the one before it", () => {
    const draw = createDraw(7);
    const line = (): string => draw.pick(["", "", "{", "}", "f();", `x${draw.below(30)} = ${draw.below(4)};`]);

    for (let round = 0; round < 400; round++) {
      const before = Array.from({ length: draw.below(24) }, line);
      const after = [...before];

      for (let step = draw.below(5); step >= 0; step--) {
        after.splice(draw.below(after.length + 1), draw.below(3), ...Array.from({ length: draw.below(3) }, line));
      }

      const [old, now] = [before.join("\n"), after.join("\n")];
      const { changes, lines } = findLineChanges(old, now);

      expect(applySheetChanges(old, changes)).toBe(now);
      expect([...lines].sort((left, right) => left - right)).toEqual([...new Set(lines)]);
      expect(changes.every(({ end, start }, index) => start <= end && start >= (changes[index - 1]?.end ?? 0))).toBe(true);
    }
  });
});
