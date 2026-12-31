import { describe, expect, it } from "vitest";

import { isSameRect } from "./rect.helper.ts";



describe("isSameRect", () => {
  it("should tell two rectangles at one place and of one size, and any that differ in one of that", () => {
    const rect = { x: 1, y: 2, width: 3, height: 4 };

    expect(isSameRect(rect, { ...rect })).toBe(true);
    expect([{ x: 0 }, { y: 0 }, { width: 0 }, { height: 0 }].some(change => isSameRect(rect, { ...rect, ...change }))).toBe(false);
  });
});
