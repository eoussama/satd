import { describe, expect, it } from "vitest";

import { AREA_COUNT, AREA_SLACK, BLOCK_GROWTH, BLOCK_QUADS, BLOCK_SPARE, DRAW_GAP, WHOLE_RUNS } from "../../src/consts/block.const.ts";



describe("the numbers a painting is kept by", () => {
  it("should cut a block that grew into blocks that are full, and take fewer quads along than a block has", () => {
    expect(BLOCK_GROWTH).toBeGreaterThanOrEqual(2);
    expect(DRAW_GAP).toBeLessThan(BLOCK_QUADS);
  });

  it("should be whole numbers from 1 up", () => {
    expect([AREA_COUNT, AREA_SLACK, BLOCK_GROWTH, BLOCK_QUADS, BLOCK_SPARE, DRAW_GAP, WHOLE_RUNS].every(value => Number.isInteger(value) && value >= 1)).toBe(true);
  });
});
