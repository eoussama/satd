import { describe, expect, it } from "vitest";

import { EFont } from "../../src/enums/font.enum.ts";
import { isTextFont } from "../../src/helpers/font.helper.ts";



describe("isTextFont", () => {
  it("should return true for the four fonts that draw text", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(isTextFont(font)).toBe(true);
    }
  });

  it("should return false for sprites and model previews", () => {
    expect(isTextFont(EFont.SPRITE)).toBe(false);
    expect(isTextFont(EFont.PREVIEW)).toBe(false);
  });
});
