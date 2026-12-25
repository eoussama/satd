import { describe, expect, it } from "vitest";

import { CHUNK_HEADER_SIZE, MAX_LIBRARY_VERSION, MIN_LIBRARY_VERSION } from "../../src/consts/chunk.const.ts";



describe("the chunk constants", () => {
  it("should give a chunk a header of three 32-bit integers", () => {
    expect(CHUNK_HEADER_SIZE).toBe(12);
  });

  it("should start at the oldest version of RenderWare the game reads, 3.4.0.0", () => {
    expect(MIN_LIBRARY_VERSION).toBe(0x34000);
  });

  it("should stop at the version of RenderWare the game was built with, 3.6.0.3", () => {
    expect(MAX_LIBRARY_VERSION).toBe(0x36003);
  });
});
