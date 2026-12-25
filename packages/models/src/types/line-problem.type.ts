/**
 * @description
 * One thing wrong with a line of one of the game's text files.
 * It costs what the line would have given and nothing else: the rest of the file is read all the same.
 */
export interface ILineProblem {

  /**
   * @description
   * The number of the line in the file, counted from 1
   */
  readonly line: number;

  /**
   * @description
   * What is wrong with the line, in plain words
   */
  readonly message: string;
}
