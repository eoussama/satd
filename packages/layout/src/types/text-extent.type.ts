import type { TNullable } from "@eoussama/core";

import type { ICutLine } from "./cut-line.type.ts";
import type { IRectangle } from "./rectangle.type.ts";



/**
 * @description
 * What shows of a text on a screen. The game stretches a whole cell of the sheet over the rectangle of every glyph,
 * and only moves the pen by the width the glyph has: the rest of the cell is empty, and nothing shows there.
 * So a glyph counts here as wide as it is, where the bounds of a layout count its whole cell.
 * See "The glyph rectangle" in docs/rendering/text.md.
 */
export interface ITextExtent {

  /**
   * @description
   * The smallest rectangle around the box of the text, its glyphs with their copies, and its buttons.
   * Glyphs with no width show nothing, and scripts write a box alone with them: they count only where there is nothing else.
   * It is null when the game draws nothing of the text.
   */
  readonly bounds: TNullable<IRectangle>;

  /**
   * @description
   * The smallest rectangle around the glyphs and the buttons of each line, without the copies that make its shadow
   * or its outline, from the top line down. It is null for a line the game draws nothing of.
   */
  readonly lines: ReadonlyArray<TNullable<IRectangle>>;

  /**
   * @description
   * What there is to each of those lines beside what is drawn of it, for one that goes past an edge of the screen.
   * It is null for a line the game draws all or nothing of.
   */
  readonly cuts: ReadonlyArray<TNullable<ICutLine>>;
}
