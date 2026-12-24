import { describe, expect, it } from "vitest";

import { ETextureFormat } from "../../src/enums/texture-format.enum.ts";



describe("the texture formats", () => {
  it("should have the five compressed layouts, the seven plain ones and the palette", () => {
    expect(Object.values(ETextureFormat)).toEqual(["dxt1", "dxt2", "dxt3", "dxt4", "dxt5", "8888", "888", "565", "555", "1555", "4444", "luminance-8", "palette-8"]);
  });
});
