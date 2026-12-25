import type { TNullable } from "@eoussama/core";
import type { IGlyphQuad } from "@satd/fonts";
import type { TColor } from "@satd/model";

import type { IFontState } from "./font-state.type.ts";
import type { IWalk } from "./walk.type.ts";



/**
 * @description
 * The glyphs a text draws, with their copies, in the order its prints draw them: all that is told of them but where they are.
 * What each list tells of a glyph is at the same place in all of them.
 */
export interface IGlyphSet {

  /**
   * @description
   * The cell of the sheet each glyph is drawn from
   */
  readonly cells: ReadonlyArray<number>;

  /**
   * @description
   * The part of the sheet that is stretched over the rectangle of each
   */
  readonly textures: ReadonlyArray<IGlyphQuad>;

  /**
   * @description
   * How much of the width of its cell each takes, where 1 is all of it
   */
  readonly shares: ReadonlyArray<number>;

  /**
   * @description
   * The color each is drawn in
   */
  readonly colors: ReadonlyArray<TColor>;

  /**
   * @description
   * How many glyphs there are once each print is drawn, those of the prints before it included
   */
  readonly ends: ReadonlyArray<number>;
}

/**
 * @description
 * What of a text is the same wherever it is moved to. What is worked out from it on the way is kept in it.
 */
export interface IReadText {

  /**
   * @description
   * The state of the font code for the text, with the edge its lines wrapped at when it was read
   */
  readonly state: IFontState;

  /**
   * @description
   * The bytes of the text, as they are handed to the font code
   */
  readonly bytes: ReadonlyArray<number>;

  /**
   * @description
   * How wide each piece of the text is that was measured so far, by the place the piece starts at
   */
  readonly measures: Map<number, number>;

  /**
   * @description
   * The lines of the text as they were last found, from the top one down
   */
  walks: ReadonlyArray<IWalk>;

  /**
   * @description
   * The glyphs those lines draw where none starts off the screen, or null until they are asked for
   */
  glyphs: TNullable<IGlyphSet>;
}
