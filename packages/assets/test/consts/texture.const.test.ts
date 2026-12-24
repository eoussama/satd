import { describe, expect, it } from "vitest";

import { MAX_TEXTURE_SIZE } from "../../src/consts/texture.const.ts";



describe("the texture constants", () => {
  it("should let a texture be as long on a side as a graphics card takes", () => {
    expect(MAX_TEXTURE_SIZE).toBe(16384);
  });
});
