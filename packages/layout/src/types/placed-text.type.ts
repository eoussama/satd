import type { TNullable } from "@eoussama/core";

import type { IFontState } from "./font-state.type.ts";
import type { IGlyphRun } from "./glyph-run.type.ts";
import type { ILine } from "./line.type.ts";
import type { IGlyphSet, IReadText } from "./read-text.type.ts";
import type { IWalk } from "./walk.type.ts";



/**
 * @description
 * The glyphs a text draws where it stands. A glyph that starts off the screen is not among them.
 */
export interface IPlacedGlyphs {

  /**
   * @description
   * The rectangle of each glyph, in pixels, four numbers for each: its left edge, its top, its right edge and its bottom
   */
  readonly places: Float32Array;

  /**
   * @description
   * What else there is to tell of each
   */
  readonly glyphs: IGlyphSet;

  /**
   * @description
   * The runs they were told in so far. The same glyphs are told in the same run each time, whichever list they are told for.
   */
  readonly runs: Array<IGlyphRun>;
}

/**
 * @description
 * Where a text stands: all that the places of its glyphs follow from, which the font buffer has no say in.
 * Its glyphs are placed the first time they are asked for: what is drawn in outline has no use for them.
 */
export interface ITextPlace {

  /**
   * @description
   * What of the text is the same wherever it is moved to
   */
  readonly read: IReadText;

  /**
   * @description
   * The state of the font code for the text where it stands
   */
  readonly state: IFontState;

  /**
   * @description
   * The lines of the text, from the top one down, where they are
   */
  readonly lines: ReadonlyArray<ILine>;

  /**
   * @description
   * What the pen comes to along each line, or null when it is not told of every line.
   * The text is printed line by line then, as printLine does it.
   */
  readonly walks: TNullable<ReadonlyArray<IWalk>>;

  /**
   * @description
   * The glyphs, or null until they are asked for, and for a text that is printed line by line
   */
  placed: TNullable<IPlacedGlyphs>;
}
