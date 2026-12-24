import { describe, expect, it } from "vitest";

import { PIXEL_FORMAT_MASK } from "../../src/consts/texture.const.ts";
import { ERasterFlag } from "../../src/enums/raster-flag.enum.ts";



describe("the raster flags", () => {
  it("should give each flag the bit RenderWare gives it", () => {
    expect(ERasterFlag).toEqual({ AUTO_MIPMAP: 0x1000, PALETTE_8: 0x2000, PALETTE_4: 0x4000, MIPMAP: 0x8000 });
  });

  it("should keep every flag above the bits of the pixel format", () => {
    for (const flag of Object.values(ERasterFlag)) {
      expect(flag & PIXEL_FORMAT_MASK).toBe(0);
    }
  });
});
