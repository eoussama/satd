import { describe, expect, it } from "vitest";

import { EDirection } from "../../src/enums/direction.enum.ts";



describe("the directions", () => {
  it("should be the four ways a position can be nudged", () => {
    expect(EDirection).toEqual({ LEFT: 0, RIGHT: 1, UP: 2, DOWN: 3 });
  });
});
