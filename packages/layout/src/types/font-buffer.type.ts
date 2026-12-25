import type { TNullable } from "@eoussama/core";

import type { TPrintSheet } from "./print-sheet.type.ts";



/**
 * @description
 * The buffer the game's font code holds text back in, as it stands between two prints.
 * The game does not draw a line when it is asked to. It writes the line there, after each of its copies,
 * and draws everything the buffer holds in one go when it empties it.
 * What a TextDraw finds there was left by the TextDraws the game printed before it.
 */
export interface IFontBuffer {

  /**
   * @description
   * How many of its bytes are in use
   */
  readonly used: number;

  /**
   * @description
   * The sheet of the text it holds, or of the text it held last. It holds text of one sheet at a time,
   * and the text of a sprite or of a model preview without a texture slot counts as text of a sheet of its own.
   * It is null when no text was written to it yet.
   */
  readonly sheet: TNullable<TPrintSheet>;

  /**
   * @description
   * Whether the last print written to it is a copy, for a shadow or an outline, and not a line itself
   */
  readonly endsOnCopy: boolean;

  /**
   * @description
   * Whether it ended on a copy the last time the game emptied it.
   * While that is so, a line does not hand the color it ends in on to the line after it.
   */
  readonly emptiedOnCopy: boolean;
}
