import { describe, expect, it } from "vitest";

import { EAlignment } from "../../src/enums/alignment.enum.ts";



describe("the alignments", () => {
  it("should number the alignments as the game does", () => {
    expect(EAlignment).toEqual({ LEFT: 1, CENTER: 2, RIGHT: 3 });
  });
});
