import { EChunkType } from "@satd/assets";
import { describe, expect, it } from "vitest";

import { EModelChunkType } from "../../src/enums/model-chunk-type.enum.ts";



describe("the chunk types of a model file", () => {
  it("should number each chunk as RenderWare does", () => {
    expect(EModelChunkType).toEqual({
      STRING: 0x02,
      TEXTURE: 0x06,
      MATERIAL: 0x07,
      MATERIAL_LIST: 0x08,
      FRAME_LIST: 0x0E,
      GEOMETRY: 0x0F,
      CLUMP: 0x10,
      UNICODE_STRING: 0x13,
      ATOMIC: 0x14,
      GEOMETRY_LIST: 0x1A,
    });
  });

  it("should leave the struct and the extension to the chunk types every RenderWare file has", () => {
    const shared: ReadonlyArray<number> = Object.values(EChunkType);

    expect(Object.values(EModelChunkType).filter(type => shared.includes(type))).toEqual([]);
  });
});
