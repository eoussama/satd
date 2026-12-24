import { describe, expect, it } from "vitest";

import { ERectAlignment } from "../../src/enums/rect-alignment.enum.ts";



describe("the alignments of rectangles", () => {
  it("should be the three lines from left to right, then the three from top to bottom", () => {
    expect(ERectAlignment).toEqual({ LEFT: 0, CENTER: 1, RIGHT: 2, TOP: 3, MIDDLE: 4, BOTTOM: 5 });
  });
});
