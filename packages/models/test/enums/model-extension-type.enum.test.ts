import { describe, expect, it } from "vitest";

import { EModelExtensionType } from "../../src/enums/model-extension-type.enum.ts";



describe("the additions of a model file", () => {
  it("should number each addition as the code that made it does", () => {
    expect(EModelExtensionType).toEqual({
      BONES: 0x0000011E,
      FRAME_NAME: 0x0253F2FE,
    });
  });

  it("should give no two additions the same number", () => {
    const types = Object.values(EModelExtensionType);

    expect(new Set(types).size).toBe(types.length);
  });
});
