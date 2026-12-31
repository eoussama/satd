import type { ITextDraw, TScope } from "@satd/model";



/**
 * @description
 * A ring whose steps are kept in an array
 */
export interface IPawnRing {

  /**
   * @description
   * The id of its group
   */
  readonly group: string;

  /**
   * @description
   * What the TextDraws of its steps have in common in their names, which is what the array is called after
   */
  readonly name: string;

  /**
   * @description
   * Whom its steps are created for
   */
  readonly scope: TScope;

  /**
   * @description
   * How many steps it has, those that are not written included
   */
  readonly length: number;

  /**
   * @description
   * The place of each step in the array, by the id of its TextDraw. The first is at the top, and the others go on clockwise.
   */
  readonly places: ReadonlyMap<string, number>;
}

/**
 * @description
 * A part of something ready-made as the code has it
 */
export interface IPawnPart {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What the code names it by
   */
  readonly handle: string;
}
