import type { IGlyphQuad } from "@satd/fonts";
import type { TColor } from "@satd/model";

import type { IRectangle } from "./rectangle.type.ts";



/**
 * @description
 * One glyph as the game draws it: a rectangle of the screen that a part of the font's sheet is stretched over
 */
export interface IPlacedGlyph {

  /**
   * @description
   * The rectangle the glyph is drawn in. Its top left corner is where the pen stood.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The cell of the sheet the glyph is drawn from.
   * A number from 208 on is no cell of the sheet: the game draws the rectangle all the same, from below the sheet.
   */
  readonly cell: number;

  /**
   * @description
   * The part of the sheet that is stretched over the rectangle, as fractions of the sheet's width and height
   */
  readonly texture: IGlyphQuad;

  /**
   * @description
   * The color the glyph is drawn in, which the alpha of the sheet is multiplied by
   */
  readonly color: TColor;
}
