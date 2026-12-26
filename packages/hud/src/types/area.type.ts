/**
 * @description
 * A part of the screen, in whole pixels
 */
export interface IArea {

  /**
   * @description
   * The first column
   */
  readonly left: number;

  /**
   * @description
   * The first row
   */
  readonly top: number;

  /**
   * @description
   * How many columns
   */
  readonly width: number;

  /**
   * @description
   * How many rows
   */
  readonly height: number;
}
