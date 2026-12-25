import { describe, expect, it } from "vitest";

import { EPaintAttribute } from "../../src/enums/paint-attribute.enum.ts";



describe("the places of what the shader that paints is handed", () => {
  it("should give the corner of a quad the first place, and what a quad holds the places after it", () => {
    expect(EPaintAttribute).toEqual({ CORNER: 0, SPAN: 1, ACROSS: 2, DOWN: 3, SLANT: 4, TINT: 5, MODE: 6 });
  });

  it("should give every place to one thing alone", () => {
    expect(new Set(Object.values(EPaintAttribute)).size).toBe(Object.keys(EPaintAttribute).length);
  });
});
