import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What a state is recorded with
 */
export interface IRecordOptions {

  /**
   * @description
   * What the step is called, such as "Move", for an undo button or a list of steps to show.
   * A step recorded without a label has none.
   */
  readonly label?: TNullable<string>;
}
