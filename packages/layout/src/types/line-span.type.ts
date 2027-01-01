import type { ILine } from "./line.type.ts";



/**
 * @description
 * Where a line lies in the text it was broken off
 */
export interface ILineSpan {

  /**
   * @description
   * The line, or what the game began as one and never drew
   */
  readonly line: Pick<ILine, "bytes" | "x" | "y">;

  /**
   * @description
   * The place in the text of its first byte that is of the text
   */
  readonly start: number;

  /**
   * @description
   * How many of its bytes stand before that one. The game put them back at the start of the line, and they have no place in the text:
   * they are the 3 bytes of a token, or none.
   */
  readonly restored: number;

  /**
   * @description
   * Whether the game draws the line
   */
  readonly isDrawn: boolean;
}
