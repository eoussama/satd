import type { EFont, TFont } from "@satd/model";

import type { TFontSheet, TFontTable } from "../enums/index.ts";



/**
 * @description
 * The fonts that draw text, the only ones that have glyphs
 */
export type TTextFont = Exclude<TFont, typeof EFont.SPRITE | typeof EFont.PREVIEW>;

/**
 * @description
 * Where a font takes its glyphs from: the sheet they are cut from, the table their widths are read in,
 * and the way it finds them on the sheet
 */
export interface IFontSource {

  /**
   * @description
   * The font
   */
  readonly font: TTextFont;

  /**
   * @description
   * The width table the pen's moves are read in
   */
  readonly table: TFontTable;

  /**
   * @description
   * The sheet its glyphs are cut from
   */
  readonly sheet: TFontSheet;

  /**
   * @description
   * Whether it is the second font of its sheet.
   * The first font reads its glyphs in the upper rows, directly.
   * The second reaches its own, which lie in the lower rows, through a remap, and has one set of letters:
   * a capital and its small letter draw the same glyph.
   */
  readonly remapped: boolean;
}
