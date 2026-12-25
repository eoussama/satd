import { describe, expect, it } from "vitest";

import { ESampling } from "../../src/enums/sampling.enum.ts";



describe("the ways a quad reads its texture", () => {
  it("should give the nearest filter and the read around a bit each, so that both can be set", () => {
    expect(ESampling).toEqual({ NEAREST: 1, WRAP: 2 });
    expect(ESampling.NEAREST & ESampling.WRAP).toBe(0);
  });
});
