import { describe, expect, it } from "vitest";

import { EColoringProblem } from "../../src/enums/coloring-problem.enum.ts";



describe("what keeps a part of a text from its color", () => {
  it("should be one of six things", () => {
    expect(EColoringProblem).toEqual({ NO_LETTER: 0, LOOSE_TILDE: 1, TOO_LONG: 2, TOO_LONG_WITH_KEY: 3, NO_WAY_BACK: 4, LOST_LETTER: 5 });
  });
});
