import type { TNullable } from "@eoussama/core";

import type { ISheetProblem } from "./problem.type.ts";



/**
 * @description
 * What arithmetic comes to
 */
export interface ISheetArithmetic {

  /**
   * @description
   * The number it gives, or null when it gives none
   */
  readonly value: TNullable<number>;

  /**
   * @description
   * What is wrong with the way it is written
   */
  readonly problems: ReadonlyArray<ISheetProblem>;
}
