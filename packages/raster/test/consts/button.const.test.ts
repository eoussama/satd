import { EButton } from "@satd/layout";
import { describe, expect, it } from "vitest";

import { PICTURED_BUTTONS } from "../../src/consts/button.const.ts";



describe("the pictured buttons", () => {
  it("should be the four the game loads a picture of on PC", () => {
    expect([...PICTURED_BUTTONS].sort()).toEqual([EButton.UP, EButton.DOWN, EButton.LEFT, EButton.RIGHT]);
  });

  it("should leave out the ten the game draws as plain rectangles", () => {
    for (const button of [EButton.CROSS, EButton.CIRCLE, EButton.SQUARE, EButton.TRIANGLE, EButton.L1, EButton.L2, EButton.L3, EButton.R1, EButton.R2, EButton.R3]) {
      expect(PICTURED_BUTTONS.has(button)).toBe(false);
    }
  });
});
