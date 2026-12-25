import { describe, expect, it } from "vitest";

import { GLYPH_BATCH_SIZE } from "../../src/consts/display.const.ts";



describe("the glyphs the game gathers", () => {
  it("should be painted 384 at a time, which is what a buffer of 1536 corners holds", () => {
    expect(GLYPH_BATCH_SIZE).toBe(384);
    expect(GLYPH_BATCH_SIZE * 4).toBe(1536);
  });
});
