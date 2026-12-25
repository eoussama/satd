import type { IIssue, TSeverity } from "@satd/model";



/**
 * @description
 * The state of what is wrong with the document: what the model's validation found the last time it ran.
 * The validation runs a moment after the document stops changing, so this can be a moment behind the document.
 */
export interface IIssuesState {

  /**
   * @description
   * The issues with the document, in the order the model lists them
   */
  issues: ReadonlyArray<IIssue>;

  /**
   * @description
   * How much the worst issue of each TextDraw matters, by the id of the TextDraw. One without an issue is not in it.
   */
  severities: ReadonlyMap<string, TSeverity>;

  /**
   * @description
   * Take the issues the validation found. A list that says what the last one said tells no listener.
   *
   * @param issues - The issues with the document
   */
  report: (issues: ReadonlyArray<IIssue>) => void;
}
