import { describe, expect, it } from "vitest";

import { EModelExtensionType } from "../../src/enums/model-extension-type.enum.ts";



describe("the additions of a model file", () => {
  it("should number each addition as the code that made it does", () => {
    expect(EModelExtensionType).toEqual({
      SKIN: 0x00000116,
      BONES: 0x0000011E,
      MATERIAL_EFFECTS: 0x00000120,
      MESHES: 0x0000050E,
      PIPELINE: 0x0253F2F3,
      HIGHLIGHT: 0x0253F2F6,
      NIGHT_COLORS: 0x0253F2F9,
      COLLISION: 0x0253F2FA,
      REFLECTION: 0x0253F2FC,
      FRAME_NAME: 0x0253F2FE,
      CUSTOM_COLLISION: 0x0253F2FF,
    });
  });

  it("should give no two additions the same number", () => {
    const types = Object.values(EModelExtensionType);

    expect(new Set(types).size).toBe(types.length);
  });
});
