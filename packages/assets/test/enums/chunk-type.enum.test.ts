import { describe, expect, it } from "vitest";

import { EChunkType } from "../../src/enums/chunk-type.enum.ts";



describe("the chunk types", () => {
  it("should number the chunks of a texture dictionary as RenderWare does", () => {
    expect(EChunkType).toEqual({ STRUCT: 0x01, EXTENSION: 0x03, TEXTURE_NATIVE: 0x15, TEXTURE_DICTIONARY: 0x16 });
  });
});
