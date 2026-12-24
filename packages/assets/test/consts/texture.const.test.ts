import { describe, expect, it } from "vitest";

import { MAX_TEXTURE_SIZE, PALETTE_8_SIZE, PIXEL_FORMAT_MASK } from "../../src/consts/texture.const.ts";



describe("the texture constants", () => {
  it("should let a texture be as long on a side as a graphics card takes", () => {
    expect(MAX_TEXTURE_SIZE).toBe(16384);
  });

  it("should find the pixel format in the second lowest byte of a raster format", () => {
    expect(PIXEL_FORMAT_MASK).toBe(0x0F00);
  });

  it("should give an 8-bit palette 256 colors of 4 bytes", () => {
    expect(PALETTE_8_SIZE).toBe(256 * 4);
  });
});
