import { describe, expect, it } from "vitest";

import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";



describe("the kinds of layout", () => {
  it("should be the three things a TextDraw is drawn as", () => {
    expect(ELayoutKind).toEqual({ TEXT: 0, SPRITE: 1, PREVIEW: 2 });
  });
});
