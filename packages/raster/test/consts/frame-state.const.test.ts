import { describe, expect, it } from "vitest";

import { DEFAULT_FRAME_STATE } from "../../src/consts/frame-state.const.ts";
import { ETextureAddress } from "../../src/enums/texture-address.enum.ts";



describe("the default frame state", () => {
  it("should be that of a frame that shows the HUD: blending on, and a texture held at its edge", () => {
    expect(DEFAULT_FRAME_STATE).toEqual({ blending: true, address: ETextureAddress.CLAMP });
  });
});
