import { MAX_SURFACE_SIZE } from "@satd/raster";
import { describe, expect, it } from "vitest";

import { ACROSS_OFFSET, COARSE_BITS, DOWN_OFFSET, MODE_OFFSET, QUAD_BYTES, QUAD_FLOATS, SLANT_OFFSET, SPAN_OFFSET, TINT_OFFSET } from "../../src/consts/instance.const.ts";



describe("the layout of a quad", () => {
  it("should take 72 bytes, which are 18 numbers of 4 bytes", () => {
    expect(QUAD_BYTES).toBe(72);
    expect(QUAD_FLOATS).toBe(18);
  });

  it("should hold four groups of four floats one after the other", () => {
    expect([SPAN_OFFSET, ACROSS_OFFSET, DOWN_OFFSET, SLANT_OFFSET]).toEqual([0, 4, 8, 12]);
  });

  it("should hold the color right after the floats, and how the quad is painted right after the color", () => {
    expect(TINT_OFFSET).toBe((SLANT_OFFSET + 4) * 4);
    expect(MODE_OFFSET).toBe(TINT_OFFSET + 4);
    expect(MODE_OFFSET + 4).toBe(QUAD_BYTES);
  });

  it("should keep as many bits of a step as a float of 32 bits has left beside a count of pixels of the longest screen", () => {
    expect(COARSE_BITS).toBe(10);
    expect(2 ** (24 - COARSE_BITS)).toBe(MAX_SURFACE_SIZE);
  });
});
