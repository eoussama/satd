import { describe, expect, it } from "vitest";

import { ANIMATION_STEP } from "../../src/consts/animation.const.ts";



describe("the animation of a skin", () => {
  it("should be stepped by 100 seconds before the skin is drawn", () => {
    expect(ANIMATION_STEP).toBe(100);
  });
});
