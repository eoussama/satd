import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";
import type { IRect } from "@satd/viewport";



/**
 * @description
 * Letters of a stretch of a line that have one color: from one of them on, up to where the next ones start or the stretch ends
 */
export interface IPieceRun {

  /**
   * @description
   * Which letter of the stretch is the first
   */
  readonly start: number;

  /**
   * @description
   * The color the tokens of the text gave them, or null for the color of the TextDraw
   */
  readonly color: TNullable<TColor>;
}

/**
 * @description
 * What a stretch of a line of a text says
 */
export interface IPieceWords {

  /**
   * @description
   * What it says, without its tokens, which take no room
   */
  readonly text: string;

  /**
   * @description
   * The colors of its letters, from the first on. There is always one at least.
   */
  readonly runs: ReadonlyArray<IPieceRun>;
}

/**
 * @description
 * A stretch of a line of a text with no button in it, as the outline view draws it
 */
export interface IPieceOutline extends IPieceWords {

  /**
   * @description
   * How many letters it starts after: the spaces the line starts with, and what the game leaves out of it at the left edge of the screen
   */
  readonly skipped: number;

  /**
   * @description
   * The rectangle that holds its glyphs, in world units
   */
  readonly rect: IRect;

  /**
   * @description
   * How wide what it says is in the interface font, as a multiple of the size it is set at
   */
  readonly width: number;
}

/**
 * @description
 * Measures how wide what a line says is in the interface font
 *
 * @param context - The context to measure on
 * @param text - What the line says
 * @returns The width, where 1 is the size of the font
 */
export type TLineMeasure = (context: CanvasRenderingContext2D, text: string) => number;
