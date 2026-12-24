import { describe, expect, it } from "vitest";

import { CLASSIC_DECIMALS, FLOAT32_DIGITS, MAX_FIXED_DECIMALS } from "../../src/consts/float.const.ts";



describe("the limits on a float", () => {
  it("should write the six decimals of the server's %f", () => {
    expect(CLASSIC_DECIMALS).toBe(6);
  });

  it("should stop the fixed style where the exact value of a float32 does", () => {
    expect(MAX_FIXED_DECIMALS).toBe(60);
  });

  it("should tell any two float32 values apart with nine digits", () => {
    expect(FLOAT32_DIGITS).toBe(9);
  });
});
