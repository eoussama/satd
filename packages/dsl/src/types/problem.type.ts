import type { TSeverity } from "@satd/model";

import type { TSheetProblemCode } from "../enums/index.ts";



/**
 * @description
 * One thing wrong with the text of a sheet, and where it is.
 * It always lies on something that was typed, so that it can be underlined.
 */
export interface ISheetProblem {

  /**
   * @description
   * What is wrong, for code to tell one problem from another
   */
  readonly code: TSheetProblemCode;

  /**
   * @description
   * How much it matters: an error when something that was written was left out or read another way,
   * a warning when everything was read
   */
  readonly severity: TSeverity;

  /**
   * @description
   * What is wrong and what was done about it, in plain words
   */
  readonly message: string;

  /**
   * @description
   * Where it starts in the text, in UTF-16 code units from 0
   */
  readonly offset: number;

  /**
   * @description
   * The line it starts on, counted from 1
   */
  readonly line: number;

  /**
   * @description
   * The column it starts at, in UTF-16 code units from 1
   */
  readonly column: number;

  /**
   * @description
   * How long it is in UTF-16 code units, which is at least 1
   */
  readonly length: number;
}
