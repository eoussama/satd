import { describe, expect, it } from "vitest";

import { MAX_TEXTURE_SIZE, PALETTE_8_SIZE } from "../../src/consts/texture.const.ts";



describe("the texture constants", () => {
  it("should let a texture be as long on a side as a graphics card takes", () => {
    expect(MAX_TEXTURE_SIZE).toBe(16384);
  });

  it("should give an 8-bit palette 256 colors of 4 bytes", () => {
    expect(PALETTE_8_SIZE).toBe(256 * 4);
  });
});
