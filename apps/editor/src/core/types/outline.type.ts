import type { IRect } from "@satd/viewport";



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
   * How many of its letters, from the first on, have the color of the TextDraw. A token colors those after them.
   */
  readonly own: number;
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
