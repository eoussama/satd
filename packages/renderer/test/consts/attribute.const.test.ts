import { describe, expect, it } from "vitest";

import { CORNERS, PAINT_ATTRIBUTE, VIEW_CORNER_ATTRIBUTE } from "../../src/consts/attribute.const.ts";



describe("the attribute constants", () => {
  it("should give the corner of a quad the first place, and what a quad holds the places after it", () => {
    expect(PAINT_ATTRIBUTE).toEqual({ CORNER: 0, SPAN: 1, ACROSS: 2, DOWN: 3, SLANT: 4, TINT: 5, MODE: 6 });
    expect(VIEW_CORNER_ATTRIBUTE).toBe(0);
  });

  it("should list the four corners of a quad as a strip of two triangles: across the top, then across the bottom", () => {
    expect(CORNERS).toEqual([0, 0, 1, 0, 0, 1, 1, 1]);
  });
});
