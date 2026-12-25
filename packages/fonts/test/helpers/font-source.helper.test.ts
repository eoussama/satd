import type { TFont } from "@satd/model";

import { EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { FONT_SOURCES } from "../../src/consts/font-source.const.ts";
import { getFontSource } from "../../src/helpers/font-source.helper.ts";



describe("getFontSource", () => {
  it("should return the source of each font that draws text", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(getFontSource(font)).toBe(FONT_SOURCES[font]);
    }
  });

  it("should return null for a sprite and for a model preview", () => {
    expect(getFontSource(EFont.SPRITE)).toBeNull();
    expect(getFontSource(EFont.PREVIEW)).toBeNull();
  });

  it("should return null for a number that is no font, below the fonts, between two of them or above them", () => {
    const numbers: ReadonlyArray<number> = [-1, -0.5, 1.5, 6, 255, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY, Number.NaN];

    for (const number of numbers) {
      expect(getFontSource(number as TFont)).toBeNull();
    }
  });
});
