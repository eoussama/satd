/**
 * @description
 * The picture of a letter of the client's interface at one size
 */
export interface ILetter {

  /**
   * @description
   * How far right of the pen it starts, in pixels
   */
  readonly left: number;

  /**
   * @description
   * How far above the baseline its first row is, in pixels
   */
  readonly rise: number;

  /**
   * @description
   * How many pixels wide it is
   */
  readonly width: number;

  /**
   * @description
   * Its pixels row by row, each with how many sixteenths of it the letter covers
   */
  readonly coverage: ReadonlyArray<number>;
}
