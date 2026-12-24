import { describe, expect, it } from "vitest";

import { EAccentStyle } from "../../src/enums/accent-style.enum.ts";



describe("the accent styles", () => {
  it("should be the two ways a byte above 127 is written", () => {
    expect(Object.values(EAccentStyle)).toEqual(["escaped", "raw"]);
  });
});
