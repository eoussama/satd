import type { IDocument } from "@satd/model";



/**
 * @description
 * What the editor keeps of a project beside its document: how the user left its TextDraws in the editor.
 * None of it is the game's. It is saved with the project and never exported.
 */
export interface IEditorData {

  /**
   * @description
   * The ids of the TextDraws that are hidden in the editor, in the order the document has them
   */
  readonly hidden: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the TextDraws that are locked in the editor, in the order the document has them
   */
  readonly locked: ReadonlyArray<string>;
}

/**
 * @description
 * A project: what the editor saves and opens again. It is the document, which is what the game is given,
 * and beside it what only the editor needs. This is the one place that says what is saved beside a document.
 */
export interface IProject {

  /**
   * @description
   * The version of the format the project is in, which tells how to read an older one
   */
  readonly version: 1;

  /**
   * @description
   * The document: the TextDraws, as a script creates them
   */
  readonly document: IDocument;

  /**
   * @description
   * What the editor keeps beside the document
   */
  readonly editor: IEditorData;
}
