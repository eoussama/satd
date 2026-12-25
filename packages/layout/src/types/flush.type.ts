import type { TFlushCause } from "../enums/index.ts";



/**
 * @description
 * One time the game empties its font buffer while it draws the TextDraws of a screen.
 * Every print the buffer holds is painted at that moment: it lies over everything painted before,
 * and under everything painted after.
 */
export interface IFlush {

  /**
   * @description
   * What made the game empty the buffer
   */
  readonly cause: TFlushCause;

  /**
   * @description
   * The place in the list of the first command it paints
   */
  readonly start: number;

  /**
   * @description
   * The place in the list right after the last command it paints.
   * It is the same place as the start when the prints the buffer held draw nothing, or nothing the list holds.
   */
  readonly end: number;
}
