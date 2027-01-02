import type { ISheetProblem } from "@satd/dsl";
import type { IDocument } from "@satd/model";



/**
 * @description
 * A screen as a tool is handed it: a file of the person's project, or a text that is in none
 */
export interface IScreenSource {

  /**
   * @description
   * The path of a .tds file, from the folder the server was started in, or whole
   */
  readonly file?: string | undefined;

  /**
   * @description
   * The screen, as text
   */
  readonly text?: string | undefined;
}

/**
 * @description
 * A screen that was read
 */
export interface IReadScreen {

  /**
   * @description
   * Its text, with everything that comes ready-made written out
   */
  readonly text: string;

  /**
   * @description
   * What the text describes
   */
  readonly document: IDocument;

  /**
   * @description
   * What is wrong with the text, by where it stands in the one that was handed over
   */
  readonly problems: ReadonlyArray<Pick<ISheetProblem, "column" | "line" | "message" | "severity">>;
}
