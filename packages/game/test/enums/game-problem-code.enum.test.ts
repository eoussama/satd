import { describe, expect, it } from "vitest";

import { EGameProblemCode } from "../../src/enums/game-problem-code.enum.ts";



describe("the codes of the problems", () => {
  it("should name what can be wrong with what a game folder holds", () => {
    expect(EGameProblemCode).toEqual({
      MISSING_FILE: "missing-file",
      UNREADABLE_FILE: "unreadable-file",
    });
  });
});
