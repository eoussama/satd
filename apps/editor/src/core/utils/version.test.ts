import { describe, expect, it } from "vitest";

import { isNewer } from "./version.ts";



describe("the version of a format", () => {
  it("should be newer when it is a higher number than the one that is read", () => {
    expect(isNewer(2, 1)).toBe(true);
    expect(isNewer(1, 1)).toBe(false);
    expect(isNewer(0, 1)).toBe(false);
  });

  it("should not be when it is no number", () => {
    expect([undefined, null, "2", {}].some(version => isNewer(version, 1))).toBe(false);
  });
});
