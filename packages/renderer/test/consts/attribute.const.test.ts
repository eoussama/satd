import { describe, expect, it } from "vitest";

import { CORNERS, VIEW_CORNER_ATTRIBUTE } from "../../src/consts/attribute.const.ts";



describe("the attribute constants", () => {
  it("should give the corner of the rectangle a screen is shown in the first place", () => {
    expect(VIEW_CORNER_ATTRIBUTE).toBe(0);
  });

  it("should list the four corners of a quad as a strip of two triangles: across the top, then across the bottom", () => {
    expect(CORNERS).toEqual([0, 0, 1, 0, 0, 1, 1, 1]);
  });
});
