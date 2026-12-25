import type { IIssue, TIssueCode } from "@satd/model";

import type { TPreviewIssue } from "../enums/preview-issue.enum.ts";



/**
 * @description
 * Something wrong with the document as the editor lists it: what the model finds, and what only the user's own game tells
 */
export interface IEditorIssue extends Omit<IIssue, "code"> {

  /**
   * @description
   * What is wrong: the rule of the model the issue breaks, or what is wrong with a model preview
   */
  readonly code: TIssueCode | TPreviewIssue;
}
