import { EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { isPlaceTextSize } from "../../src/helpers/place.helper.ts";



describe("isPlaceTextSize", () => {
  it("should be true of text that is aligned to the left or to the right, and of nothing else", () => {
    const table = Object.values(EFont).map(font => Object.values(EAlignment).map(alignment => isPlaceTextSize(font, alignment)));

    expect(table).toEqual([
      [true, false, true],
      [true, false, true],
      [true, false, true],
      [true, false, true],
      [false, false, false],
      [false, false, false],
    ]);
  });

  it("should take the x of a sprite and of a model preview for a size, whatever the alignment", () => {
    expect(isPlaceTextSize(EFont.SPRITE, EAlignment.LEFT)).toBe(false);
    expect(isPlaceTextSize(EFont.PREVIEW, EAlignment.RIGHT)).toBe(false);
  });
});
