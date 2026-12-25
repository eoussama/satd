import { describe, expect, it } from "vitest";

import { DEPTH_MAX } from "../../src/consts/target.const.ts";



describe("the depth buffer of a model preview", () => {
  it("should hold 24 bits for a pixel", () => {
    expect(DEPTH_MAX).toBe(2 ** 24 - 1);
  });
});
