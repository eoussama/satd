import { describe, expect, it } from "vitest";

import { PIXEL_CENTER, TEXEL_CENTER } from "../../src/consts/pixel.const.ts";



describe("the pixel constants", () => {
  it("should put the center of a pixel at a whole coordinate, as Direct3D 9 does", () => {
    expect(PIXEL_CENTER).toBe(0);
  });

  it("should put the center of a texel half a texel in", () => {
    expect(TEXEL_CENTER).toBe(0.5);
  });
});
