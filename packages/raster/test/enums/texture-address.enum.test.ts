import { describe, expect, it } from "vitest";

import { ETextureAddress } from "../../src/enums/texture-address.enum.ts";



describe("the texture addresses", () => {
  it("should be numbered as RenderWare numbers them", () => {
    expect(ETextureAddress).toEqual({ WRAP: 1, CLAMP: 3 });
  });
});
