import { describe, expect, it } from "vitest";

import { toFinite } from "../../src/helpers/number.helper.ts";



describe("toFinite", () => {
  it("should leave a finite number as it is", () => {
    for (const value of [0, 1, -1, 0.1, -123.456, 5e-324, Number.MAX_SAFE_INTEGER, Number.MAX_VALUE, -Number.MAX_VALUE]) {
      expect(toFinite(value)).toBe(value);
    }
  });

  it("should stop a number too large to hold at the largest a number holds", () => {
    expect(toFinite(Number.POSITIVE_INFINITY)).toBe(Number.MAX_VALUE);
    expect(toFinite(Number.NEGATIVE_INFINITY)).toBe(-Number.MAX_VALUE);
    expect(toFinite(Number.MAX_VALUE * 2)).toBe(Number.MAX_VALUE);
  });

  it("should take what is not a number for 0", () => {
    expect(toFinite(Number.NaN)).toBe(0);
  });

  it("should turn a negative zero into the plain one", () => {
    expect(toFinite(-0)).toBe(0);
    expect(toFinite(Math.round(-0.2))).toBe(0);
  });
});
