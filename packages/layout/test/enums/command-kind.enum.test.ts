import { describe, expect, it } from "vitest";

import { ECommandKind } from "../../src/enums/command-kind.enum.ts";



describe("the kinds of command", () => {
  it("should be the five things a display list paints", () => {
    expect(ECommandKind).toEqual({ RECTANGLE: 0, GLYPH: 1, BUTTON: 2, SPRITE: 3, PREVIEW: 4 });
  });
});
