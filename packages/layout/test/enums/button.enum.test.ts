import { describe, expect, it } from "vitest";

import { EButton } from "../../src/enums/button.enum.ts";



describe("the buttons", () => {
  it("should number the buttons as the game does, from 1", () => {
    expect(EButton).toEqual({
      UP: 1,
      DOWN: 2,
      LEFT: 3,
      RIGHT: 4,
      CROSS: 5,
      CIRCLE: 6,
      SQUARE: 7,
      TRIANGLE: 8,
      L1: 9,
      L2: 10,
      L3: 11,
      R1: 12,
      R2: 13,
      R3: 14,
    });
  });
});
