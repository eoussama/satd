import { describe, expect, it } from "vitest";

import { SNAP_TOLERANCE } from "../../src/consts/tolerance.const.ts";



describe("the tolerance", () => {
  it("should be a millionth of a unit", () => {
    expect(SNAP_TOLERANCE).toBe(0.000001);
  });

  it("should be wider than the noise floats leave in a sum", () => {
    expect(Math.abs(0.1 + 0.2 - 0.3)).toBeLessThan(SNAP_TOLERANCE);
    expect(Math.abs(640.1 + 447.2 - 1087.3)).toBeLessThan(SNAP_TOLERANCE);
  });
});
