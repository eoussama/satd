import { describe, expect, it } from "vitest";

import { EFilterMode } from "../../src/enums/filter-mode.enum.ts";



describe("the filter modes", () => {
  it("should number the filter modes as RenderWare does, from nearest at 1", () => {
    expect(EFilterMode).toEqual({ NEAREST: 1, LINEAR: 2, MIP_NEAREST: 3, MIP_LINEAR: 4, LINEAR_MIP_NEAREST: 5, LINEAR_MIP_LINEAR: 6 });
  });
});
