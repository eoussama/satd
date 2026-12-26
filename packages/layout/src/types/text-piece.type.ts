/**
 * @description
 * Prints of a text that follow one another with the font buffer not emptied in between
 */
export interface ITextPiece {

  /**
   * @description
   * Whether the game empties its font buffer right before it writes the first of them
   */
  readonly emptiesBuffer: boolean;

  /**
   * @description
   * The first of the prints, counted from 0 for the first print of the text
   */
  readonly from: number;

  /**
   * @description
   * The print after the last of them
   */
  readonly to: number;

  /**
   * @description
   * Which of the glyphs of the text is the first they draw, counted from 0
   */
  readonly first: number;

  /**
   * @description
   * How many glyphs they draw. It is none for a text that is printed line by line, whose glyphs are not counted.
   */
  readonly count: number;
}
