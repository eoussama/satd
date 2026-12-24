import { describe, expect, it } from "vitest";

import { OVERRIDES_VERSION } from "../../src/consts/overrides.const.ts";



describe("the overrides version", () => {
  it("should be the first version of the format", () => {
    expect(OVERRIDES_VERSION).toBe(1);
  });
});
