import type { LETTERS } from "../consts/index.ts";



/**
 * @description
 * How many pixels the letters of the client's interface can have to the em
 */
export type TLetterSize = keyof typeof LETTERS;

/**
 * @description
 * A font of the client's interface: Arial Bold at one size, as Windows gives it to a client that asks for a height.
 * The heights are whole pixels, and are not the ones that were asked for.
 */
export interface IInterfaceFont {

  /**
   * @description
   * How many pixels its letters have to the em
   */
  readonly size: TLetterSize;

  /**
   * @description
   * How high a line is, in pixels
   */
  readonly line: number;

  /**
   * @description
   * How far the baseline is under the top of a line, in pixels
   */
  readonly ascent: number;

  /**
   * @description
   * Whether how much nearer the letters of a pair stand is rounded to whole pixels, as in the list of kills, or cut to them, as in the chat
   */
  readonly roundsPairs: boolean;
}

/**
 * @description
 * Where the letters of a text stand
 */
export interface ITextMeasure {

  /**
   * @description
   * Where the pen is for each letter, in whole pixels from the start of the text
   */
  readonly pens: ReadonlyArray<number>;

  /**
   * @description
   * How wide the text is, in pixels
   */
  readonly width: number;
}
