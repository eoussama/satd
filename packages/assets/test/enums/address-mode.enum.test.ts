import { describe, expect, it } from "vitest";

import { EAddressMode } from "../../src/enums/address-mode.enum.ts";



describe("the address modes", () => {
  it("should number the address modes as RenderWare does, from wrap at 1", () => {
    expect(EAddressMode).toEqual({ WRAP: 1, MIRROR: 2, CLAMP: 3, BORDER: 4 });
  });
});
