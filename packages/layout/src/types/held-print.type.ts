import type { TPrintSheet } from "./print-sheet.type.ts";
import type { IPrint } from "./print.type.ts";



/**
 * @description
 * A print as the game's font buffer holds it until the buffer is emptied:
 * with the TextDraw it belongs to and the sheet its glyphs are cut from
 */
export interface IHeldPrint {

  /**
   * @description
   * The id of the TextDraw the print is of
   */
  readonly textdrawId: string;

  /**
   * @description
   * The sheet the glyphs of the print are cut from, or its font for the text of a sprite or of a model preview
   * without a texture slot, which is cut from no sheet and has no glyph to paint
   */
  readonly sheet: TPrintSheet;

  /**
   * @description
   * The print: a line, or one of the copies that make its shadow or its outline
   */
  readonly print: IPrint;
}
