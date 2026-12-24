import { describe, expect, it } from "vitest";

import { EHandle } from "../../src/enums/handle.enum.ts";



describe("the handles", () => {
  it("should be the four corners and the four sides, clockwise from the top left corner", () => {
    expect(EHandle).toEqual({
      TOP_LEFT: 0,
      TOP: 1,
      TOP_RIGHT: 2,
      RIGHT: 3,
      BOTTOM_RIGHT: 4,
      BOTTOM: 5,
      BOTTOM_LEFT: 6,
      LEFT: 7,
    });
  });
});
