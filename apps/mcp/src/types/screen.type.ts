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
   * What is meant by the text that was handed over, without what a chat puts around one. This is what goes into a file.
   */
  readonly source: string;

  /**
   * @description
   * The same with everything that comes ready-made written out
   */
  readonly text: string;

  /**
   * @description
   * Whether the text says anything of a screen that the language knows, be the rest of it wrong, and is no other text
   */
  readonly isScreen: boolean;

  /**
   * @description
   * What the text describes
   */
  readonly document: IDocument;

  /**
   * @description
   * What is wrong with the text, by where it stands in `source`
   */
  readonly problems: ReadonlyArray<Pick<ISheetProblem, "column" | "line" | "message" | "severity">>;
}
