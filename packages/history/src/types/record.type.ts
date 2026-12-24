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

  /**
   * @description
   * What tells the changes that belong together, such as the letters typed in one field or the nudges of one selection.
   * A change recorded under the key of the change right before it becomes part of its step, so one undo takes back both.
   * Another key or no key starts a new step, and so does the same key once an undo, a redo, a jump, a clear
   * or the step of a gesture has come between.
   * The history keeps no clock: a change that comes too long after the last one is recorded under another key.
   */
  readonly mergeKey?: TNullable<string>;
}
