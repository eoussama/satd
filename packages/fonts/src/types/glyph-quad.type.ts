/**
 * @description
 * The part of a sheet the game samples for one glyph, which it stretches over the glyph's rectangle on the screen.
 * Its left, right and top edges are straight. Its bottom edge is level for most glyphs and slants for the short ones
 * of the last row, so it is given at both corners.
 * What returns one says whether its numbers are fractions of the sheet or texels.
 */
export interface IGlyphQuad {

  /**
   * @description
   * Where its left edge is, across the sheet
   */
  readonly left: number;

  /**
   * @description
   * Where its right edge is, across the sheet
   */
  readonly right: number;

  /**
   * @description
   * Where its top edge is, down the sheet
   */
  readonly top: number;

  /**
   * @description
   * Where its bottom left corner is, down the sheet
   */
  readonly bottomLeft: number;

  /**
   * @description
   * Where its bottom right corner is, down the sheet
   */
  readonly bottomRight: number;
}
