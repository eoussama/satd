import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { TPawnIssueCode } from "../enums/index.ts";



/**
 * @description
 * A stretch of source code, counted in UTF-16 code units from 0
 */
export interface IPawnRange {

  /**
   * @description
   * Where the stretch starts
   */
  readonly start: number;

  /**
   * @description
   * Where the stretch ends, which is the place after its last character
   */
  readonly end: number;
}

/**
 * @description
 * Something that went wrong, or could not be done as asked, between a TextDraw and its Pawn code
 */
export interface IPawnIssue {

  /**
   * @description
   * What went wrong
   */
  readonly code: TPawnIssueCode;

  /**
   * @description
   * How much the issue matters
   */
  readonly severity: TSeverity;

  /**
   * @description
   * The id of the TextDraw the issue is with, or null when it is with no TextDraw in particular
   */
  readonly textdrawId: TNullable<string>;

  /**
   * @description
   * Where the issue is in the code that was read, or null when no code was read
   */
  readonly range: TNullable<IPawnRange>;

  /**
   * @description
   * What went wrong and what was done about it, in plain words
   */
  readonly message: string;
}

/**
 * @description
 * An issue with code that was read, which always has a place in that code
 */
export interface IPawnLocatedIssue extends IPawnIssue {

  /**
   * @description
   * Where the issue is in the code that was read
   */
  readonly range: IPawnRange;

  /**
   * @description
   * Whether what the issue is with was read all the same, as something the code does not plainly say, such as
   * alignment 0 as left. Otherwise it was not read: no TextDraw holds what it says.
   */
  readonly isGuess: boolean;
}
