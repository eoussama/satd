/**
 * @description
 * How much the game paints for one TextDraw of a screen
 */
export interface ITextDrawQuads {

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;

  /**
   * @description
   * How many quads the game paints for it: its box, each of its glyphs with each of their copies, its buttons,
   * or its one picture. It is 0 for a TextDraw the game paints nothing for.
   */
  readonly quads: number;
}

/**
 * @description
 * What a display list comes to, in numbers an editor can show.
 * A quad is one rectangle the game paints, which is what a command of the list is.
 */
export interface IDisplaySummary {

  /**
   * @description
   * How many quads the game paints for the whole screen
   */
  readonly quads: number;

  /**
   * @description
   * How many times the game empties its font buffer, the time the frame ends on included
   */
  readonly flushes: number;

  /**
   * @description
   * How many quads the game paints for each TextDraw, in the order it draws them
   */
  readonly textdraws: ReadonlyArray<ITextDrawQuads>;
}
