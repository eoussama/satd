import type { TNullable } from "@eoussama/core";

import type { TIssueCode, TSeverity } from "../enums/index.ts";



/**
 * @description
 * Something the game or the server would refuse, drop or distort in a TextDraw or a document
 */
export interface IIssue {

  /**
   * @description
   * The rule the issue breaks
   */
  readonly code: TIssueCode;

  /**
   * @description
   * How much the issue matters
   */
  readonly severity: TSeverity;

  /**
   * @description
   * The id of the TextDraw the issue is with, or null when it is with the document as a whole
   */
  readonly textdrawId: TNullable<string>;

  /**
   * @description
   * What is wrong and what comes of it, in plain words
   */
  readonly message: string;
}
