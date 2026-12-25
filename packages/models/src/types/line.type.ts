/**
 * @description
 * A line of one of the game's text files, as the game takes it out of the file
 */
export interface ILine {

  /**
   * @description
   * The number the line has in the file, counted from 1.
   * A line too long for the game to read at once comes as several pieces, which all have its number.
   */
  readonly number: number;

  /**
   * @description
   * The characters of the line, one for each byte, without the line feed that ends it.
   * It stops at a zero byte, as the line does for the game.
   */
  readonly text: string;
}
