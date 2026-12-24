import { describe, expect, it } from "vitest";

import { EColorStyle } from "../../src/enums/color-style.enum.ts";



describe("the color styles", () => {
  it("should be the two ways a color is written", () => {
    expect(Object.values(EColorStyle)).toEqual(["hex", "decimal"]);
  });
});
