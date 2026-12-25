import { describe, expect, it } from "vitest";

import { ERunMode } from "../../src/enums/run-mode.enum.ts";



describe("the modes of a run", () => {
  it("should be bits of their own, which can be added up", () => {
    expect(ERunMode).toEqual({ BLENDED: 1, WRAP: 2, NEAREST: 4 });
  });
});
