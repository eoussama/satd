/**
 * @description
 * A line of a text, by where a caret stands along it. Its places are those of the text a TextDraw has, in UTF-16 code units from 0.
 */
export interface ITracedLine {

  /**
   * @description
   * The place the line starts at
   */
  readonly start: number;

  /**
   * @description
   * The place it ends at. It is the one the next line starts at where the line wrapped, and the one before the token where a new line token ended it.
   */
  readonly end: number;

  /**
   * @description
   * Where a caret stands across the screen, in pixels, at each place from the start of the line to its end
   */
  readonly stops: ReadonlyArray<number>;

  /**
   * @description
   * The top of the line, in pixels from the top of the screen
   */
  readonly top: number;

  /**
   * @description
   * Whether the game draws the line. It draws none of what comes after a new line token that ends the text, where a caret stands all the same.
   */
  readonly isDrawn: boolean;
}

/**
 * @description
 * Where a caret stands at every place of a text
 */
export interface ITextTrace {

  /**
   * @description
   * The lines, from the top one down. There is always one, also of a text that says nothing.
   */
  readonly lines: ReadonlyArray<ITracedLine>;

  /**
   * @description
   * The distance from the top of one line to the top of the next, in pixels, which is below zero where the lines go up the screen
   */
  readonly pitch: number;

  /**
   * @description
   * How far a space moves the pen, in pixels
   */
  readonly space: number;
}
