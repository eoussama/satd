import { describe, expect, it } from "vitest";

import { BYTES_PER_PIXEL, MAX_SURFACE_SIZE } from "../../src/consts/surface.const.ts";



describe("the surface constants", () => {
  it("should count four bytes for a pixel", () => {
    expect(BYTES_PER_PIXEL).toBe(4);
  });

  it("should stop a side at 16384 pixels", () => {
    expect(MAX_SURFACE_SIZE).toBe(16384);
  });
});
