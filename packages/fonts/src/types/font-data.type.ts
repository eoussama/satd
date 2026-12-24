/**
 * @description
 * One of the two width tables of data/fonts.dat, in the numbers the file gives.
 * A width is in the texels of a cell, which is 32 wide: the pen moves by it, times the scale of the letters.
 */
export interface IFontTable {

  /**
   * @description
   * The proportional widths, one for each of the 208 slots of a sheet, in order: what [PROP] lists
   */
  readonly widths: ReadonlyArray<number>;

  /**
   * @description
   * The one width every glyph has when proportional is off: what [UNPROP] gives
   */
  readonly unproportional: number;

  /**
   * @description
   * What [REPLACEMENT_SPACE_CHAR] gives.
   * The game keeps it right after the 208 widths, so it is the width of slot 208,
   * the slot the exclamation mark of font 3 is sent to.
   */
  readonly replacementSpace: number;
}

/**
 * @description
 * The widths of every glyph, as one data/fonts.dat gives them.
 * They are the user's own file's: the stock numbers are Rockstar's and are not part of this project.
 */
export interface IFontData {

  /**
   * @description
   * The two tables, each under the number the file gives it
   */
  readonly tables: readonly [IFontTable, IFontTable];
}
