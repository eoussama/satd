import { describe, expect, it } from "vitest";

import { ETextureFlag } from "../../src/enums/texture-flag.enum.ts";



describe("the texture flags", () => {
  it("should give each flag its bit of the last byte of the header", () => {
    expect(ETextureFlag).toEqual({ ALPHA: 0x01, CUBE_MAP: 0x02, AUTO_MIPMAP: 0x04, COMPRESSED: 0x08 });
  });
});
