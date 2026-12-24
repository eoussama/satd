import { describe, expect, it } from "vitest";

import { EFontSection } from "../../src/enums/font-section.enum.ts";



describe("the sections of fonts.dat", () => {
  it("should name the five sections as the game matches them", () => {
    expect(EFontSection).toEqual({
      TOTAL_FONTS: "[TOTAL_FONTS]",
      FONT_ID: "[FONT_ID]",
      PROP: "[PROP]",
      UNPROP: "[UNPROP]",
      REPLACEMENT_SPACE_CHAR: "[REPLACEMENT_SPACE_CHAR]",
    });
  });
});
