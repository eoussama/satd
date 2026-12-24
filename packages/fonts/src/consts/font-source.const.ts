import type { IFontSource, TTextFont } from "../types/index.ts";

import { EFont } from "@satd/model";

import { EFontSheet, EFontTable } from "../enums/index.ts";



/**
 * @description
 * Where each font that draws text takes its glyphs from.
 * Fonts 0 and 2 share the sheet font2 and the first width table, fonts 1 and 3 the sheet font1 and the second table.
 * It is the game's own pairing, and the widths of the stock fonts.dat agree with it:
 * the table the file numbers 0 has the fixed width of 27, the one it numbers 1 has 20.
 */
export const FONT_SOURCES: Readonly<Record<TTextFont, IFontSource>> = {
  [EFont.GOTHIC]: { font: EFont.GOTHIC, table: EFontTable.GOTHIC, sheet: EFontSheet.FONT2, remapped: false },
  [EFont.SUBTITLES]: { font: EFont.SUBTITLES, table: EFontTable.SUBTITLES, sheet: EFontSheet.FONT1, remapped: false },
  [EFont.MENU]: { font: EFont.MENU, table: EFontTable.GOTHIC, sheet: EFontSheet.FONT2, remapped: true },
  [EFont.PRICEDOWN]: { font: EFont.PRICEDOWN, table: EFontTable.SUBTITLES, sheet: EFontSheet.FONT1, remapped: true },
};
