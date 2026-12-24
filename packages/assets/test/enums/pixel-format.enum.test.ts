import { describe, expect, it } from "vitest";

import { PIXEL_FORMAT_MASK } from "../../src/consts/texture.const.ts";
import { EPixelFormat } from "../../src/enums/pixel-format.enum.ts";



describe("the pixel formats", () => {
  it("should give each pixel format the bits RenderWare gives it", () => {
    expect(EPixelFormat).toEqual({
      RGBA_1555: 0x0100,
      RGB_565: 0x0200,
      RGBA_4444: 0x0300,
      LUMINANCE_8: 0x0400,
      RGBA_8888: 0x0500,
      RGB_888: 0x0600,
      RGB_555: 0x0A00,
    });
  });

  it("should keep every pixel format within the bits a raster format has for it", () => {
    for (const format of Object.values(EPixelFormat)) {
      expect(format & PIXEL_FORMAT_MASK).toBe(format);
    }
  });
});
