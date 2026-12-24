import { describe, expect, it } from "vitest";

import { EFloatStyle } from "../../src/enums/float-style.enum.ts";



describe("the float styles", () => {
  it("should be the three ways a float is written", () => {
    expect(Object.values(EFloatStyle)).toEqual(["shortest", "classic", "fixed"]);
  });
});
