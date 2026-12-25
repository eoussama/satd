import type { IDocument } from "@satd/model";

import type { ISheetOutline } from "./outline.type.ts";
import type { ISheetProblem } from "./problem.type.ts";



/**
 * @description
 * A sheet that was read: the document it describes, what is wrong with its text, and where everything stands
 */
export interface ISheet {

  /**
   * @description
   * The document the text describes, as far as it could be read. It is always one the model accepts.
   */
  readonly document: IDocument;

  /**
   * @description
   * What is wrong with the text, in the order it stands in it
   */
  readonly problems: ReadonlyArray<ISheetProblem>;

  /**
   * @description
   * Where each TextDraw, each group and each named value is written
   */
  readonly outline: ISheetOutline;
}
