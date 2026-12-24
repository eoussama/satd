import { describe, expect, it } from "vitest";

import { EFontSheet } from "../../src/enums/font-sheet.enum.ts";



describe("the sheets", () => {
  it("should name the two sheets as fonts.txd names their textures", () => {
    expect(EFontSheet).toEqual({ FONT1: "font1", FONT2: "font2" });
  });
});
