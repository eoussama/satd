/**
 * @description
 * One thing wrong with the text or the value a document is read from, and where it is
 */
export interface IParseProblem {

  /**
   * @description
   * Where the problem is, such as textdraws[2].position.x.
   * It is empty when the problem is with the document as a whole.
   */
  readonly path: string;

  /**
   * @description
   * What was expected there, in plain words
   */
  readonly message: string;
}
