import { EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { FONT_SOURCES } from "../../src/consts/font-source.const.ts";
import { EFontSheet } from "../../src/enums/font-sheet.enum.ts";
import { EFontTable } from "../../src/enums/font-table.enum.ts";



describe("the font sources", () => {
  it("should have one for each font that draws text, under its own number", () => {
    expect(Object.keys(FONT_SOURCES)).toEqual(["0", "1", "2", "3"]);

    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) {
      expect(FONT_SOURCES[font].font).toBe(font);
    }
  });

  it("should give fonts 0 and 2 the sheet font2 and the first table", () => {
    for (const font of [EFont.GOTHIC, EFont.MENU]) {
      expect(FONT_SOURCES[font].sheet).toBe(EFontSheet.FONT2);
      expect(FONT_SOURCES[font].table).toBe(EFontTable.GOTHIC);
    }
  });

  it("should give fonts 1 and 3 the sheet font1 and the second table", () => {
    for (const font of [EFont.SUBTITLES, EFont.PRICEDOWN]) {
      expect(FONT_SOURCES[font].sheet).toBe(EFontSheet.FONT1);
      expect(FONT_SOURCES[font].table).toBe(EFontTable.SUBTITLES);
    }
  });

  it("should have fonts 0 and 1 read their sheet directly, and fonts 2 and 3 through the remap", () => {
    expect(FONT_SOURCES[EFont.GOTHIC].remapped).toBe(false);
    expect(FONT_SOURCES[EFont.SUBTITLES].remapped).toBe(false);
    expect(FONT_SOURCES[EFont.MENU].remapped).toBe(true);
    expect(FONT_SOURCES[EFont.PRICEDOWN].remapped).toBe(true);
  });
});
