import type { IDocument } from "@satd/model";



/**
 * @description
 * What duplicating TextDraws gives: the document with the copies in it, and which they are
 */
export interface IDuplication {

  /**
   * @description
   * The document with the copies in it
   */
  readonly document: IDocument;

  /**
   * @description
   * The ids of the copies, in the order the document has them
   */
  readonly copies: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the TextDraws they are copies of, in the order of the copies
   */
  readonly sources: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the groups that are copies as one, which are in no other of them
   */
  readonly groups: ReadonlyArray<string>;
}
