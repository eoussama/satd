import { describe, expect, it } from "vitest";

import { EDistribution } from "../../src/enums/distribution.enum.ts";



describe("the distributions", () => {
  it("should tell equal gaps from equal centers", () => {
    expect(EDistribution).toEqual({ GAPS: 0, CENTERS: 1 });
  });
});
