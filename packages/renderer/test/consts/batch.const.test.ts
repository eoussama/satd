import { describe, expect, it } from "vitest";

import { BATCH_FIELDS, FRAME_CAPACITY, FRAME_GROWTH, TEXTURE_UNITS } from "../../src/consts/batch.const.ts";



describe("the batch constants", () => {
  it("should read from eight textures in one draw call, half of what a context of WebGL2 always has", () => {
    expect(TEXTURE_UNITS).toBe(8);
  });

  it("should start the buffers with room for 1024 quads, and double them when they are too small", () => {
    expect(FRAME_CAPACITY).toBe(1024);
    expect(FRAME_GROWTH).toBe(2);
  });

  it("should keep three numbers for each draw call", () => {
    expect(BATCH_FIELDS).toBe(3);
  });
});
