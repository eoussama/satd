import { describe, expect, it } from "vitest";

import { holdNeat, toNeat } from "./neat.helper.ts";



describe("a number that reads well", () => {
  it("should have the fewest decimals that keep it near enough", () => {
    expect(toNeat(101.33333, 0.01)).toBe(101.33);
    expect(toNeat(101.33333, 0.05)).toBe(101.3);
    expect(toNeat(101.99999, 0.01)).toBe(102);
    expect(toNeat(-0.4833333, 0.001)).toBe(-0.483);
  });

  it("should have four decimals at most, however near it is asked to be", () => {
    expect(toNeat(0.123456789, 0)).toBe(0.1235);
  });

  it("should go up from halfway, which floats make a hair less than halfway of some numbers", () => {
    expect(0.285 * 100).toBeLessThan(28.5);
    expect(toNeat(0.285, 0.0051)).toBe(0.29);
    expect(toNeat(-0.285, 0.0051)).toBe(-0.28);
  });

  it("should keep a number that reads well as it is, and write zero without a sign", () => {
    expect(toNeat(0.48, 0)).toBe(0.48);
    expect(Object.is(toNeat(-0.0001, 0.001), 0)).toBe(true);
  });

  it("should be the number there was when the one that was worked out is as good as the same", () => {
    expect(holdNeat(100.123457, 100.1234567, 0.001)).toBe(100.1234567);
    expect(holdNeat(100.2, 100.1234567, 0.001)).toBe(100.2);
  });
});
