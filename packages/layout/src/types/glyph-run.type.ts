import type { IGlyphQuad, TFontSheet } from "@satd/fonts";
import type { TColor } from "@satd/model";

import type { GLYPH_RUN } from "../consts/index.ts";
import type { TCommand } from "./command.type.ts";



/**
 * @description
 * Glyphs of one TextDraw the game paints one after the other, all cut from one sheet: what a glyph command says of each,
 * said in numbers that lie side by side. A screen has tens of thousands of glyphs, and a drag makes all of those anew
 * that go along with it: as commands they are a few hundred thousand objects a picture.
 * The glyphs are some of those the arrays hold, from the first on, and the arrays are shared by the runs of one text.
 * They are told in one run also where the game empties its font buffer between them, which it does elsewhere after nearly any edit.
 * Only the text it empties the buffer of once the frame ends is told apart from what comes before it: it is painted under other settings.
 */
export interface IGlyphRun {

  /**
   * @description
   * What tells it from a command
   */
  readonly kind: typeof GLYPH_RUN;

  /**
   * @description
   * The id of the TextDraw it is painted for
   */
  readonly textdrawId: string;

  /**
   * @description
   * The sheet the glyphs are cut from
   */
  readonly sheet: TFontSheet;

  /**
   * @description
   * Which glyph of the arrays is its first
   */
  readonly first: number;

  /**
   * @description
   * How many glyphs it has, which is one at least
   */
  readonly count: number;

  /**
   * @description
   * The rectangles of the glyphs, in pixels, four numbers for each: its left edge, its top, its right edge and its bottom.
   * They lose nothing here: the game keeps 32 bits of every number.
   */
  readonly places: Float32Array;

  /**
   * @description
   * The part of the sheet that is stretched over the rectangle of each glyph
   */
  readonly textures: ReadonlyArray<IGlyphQuad>;

  /**
   * @description
   * The color each glyph is tinted with
   */
  readonly colors: ReadonlyArray<TColor>;
}

/**
 * @description
 * One or more of the things a display list paints, in the order it paints them: a command, or a run of glyphs.
 * The same run in two lists paints the same thing: whoever paints one list after another can go by that,
 * and work out anew only what is another run.
 */
export type TRun = TCommand | IGlyphRun;
