import type { TNullable } from "@eoussama/core";
import type { IIssue, TIssueCode, TSeverity } from "@satd/model";

import type { TClickIssue } from "../enums/click-issue.enum.ts";
import type { TPreviewIssue } from "../enums/preview-issue.enum.ts";
import type { TScriptIssue } from "../enums/script-issue.enum.ts";
import type { TSpriteIssue } from "../enums/sprite-issue.enum.ts";
import type { TTextIssue } from "../enums/text-issue.enum.ts";



/**
 * @description
 * Something to say of the document as the editor lists it: what the model finds wrong, what only the user's own game tells,
 * what the script a TextDraw came from computes, and what is good to know of a text or of a sprite
 */
export interface IEditorIssue extends Omit<IIssue, "code" | "severity"> {

  /**
   * @description
   * What is wrong: the rule of the model the issue breaks, what is wrong with a model preview, with a text or with where it is clicked,
   * what a script computes, or how the game draws a sprite
   */
  readonly code: TClickIssue | TIssueCode | TPreviewIssue | TScriptIssue | TSpriteIssue | TTextIssue;

  /**
   * @description
   * How much it matters, or null for a note: nothing is wrong, and something is good to know. A note is listed after the issues,
   * and is neither counted nor marked anywhere else.
   */
  readonly severity: TNullable<TSeverity>;
}
