import type { TAccentStyle } from "../enums/index.ts";



/**
 * @description
 * How a string is written in Pawn code
 */
export interface IStringOptions {

  /**
   * @description
   * How a byte above 127 is written
   */
  readonly accents: TAccentStyle;

  /**
   * @description
   * Whether the string is passed with format arguments after it.
   * The server then reads a percent sign as the start of a specifier, so one that is to be shown is written twice.
   */
  readonly format: boolean;
}
