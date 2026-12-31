import { describe, expect, it } from "vitest";

import { formatDistance } from "./distance.helper.ts";



describe("a distance in words", () => {
  it("should be in canvas units, with the decimals it has and two at most", () => {
    expect([formatDistance(40, 3), formatDistance(25.1, 2), formatDistance(30, 3), formatDistance(0, 3)]).toEqual(["13.33", "12.55", "10", "0"]);
    expect(formatDistance(100, 12)).toBe("8.33");
  });

  it("should tell one distance the same wherever it is measured, also where it is off by just as much as the rounding makes it", () => {
    expect([263.36 - 1e-10, 263.36, 263.36 + 1e-10].map(distance => formatDistance(distance, 3))).toEqual(["87.8", "87.8", "87.8"]);
    expect(formatDistance(263.34, 3)).toBe("87.78");
  });

  it("should leave out what only the rounding of the two places made", () => {
    expect([9.993, 10.003, 9.99].map(distance => formatDistance(distance * 3, 3))).toEqual(["10", "10", "10"]);
    expect(formatDistance(1e-9, 3)).toBe("0");
    expect(formatDistance(9.95 * 3, 3)).toBe("9.95");
  });
});
