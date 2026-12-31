import type { TNullable } from "@eoussama/core";

import type { IGrid, IRepeated } from "../repeat.type.ts";



/**
 * @description
 * The state of what repeats what is selected in a grid
 */
export interface IRepeatState {

  /**
   * @description
   * What is repeated, or null while nothing is
   */
  repeated: TNullable<IRepeated>;

  /**
   * @description
   * The numbers that are asked for
   */
  asked: IGrid;

  /**
   * @description
   * The numbers of the grid the document has: the last ones asked for that a server holds
   */
  shown: IGrid;

  /**
   * @description
   * The numbers of the grid that was kept last in this window, or null when none was
   */
  used: TNullable<IGrid>;

  /**
   * @description
   * Begin to repeat something, of which the document has no copy yet
   *
   * @param repeated - What is repeated
   * @param asked - The numbers to begin with
   */
  start: (repeated: IRepeated, asked: IGrid) => void;

  /**
   * @description
   * Take other numbers that are asked for
   *
   * @param asked - The numbers
   */
  ask: (asked: IGrid) => void;

  /**
   * @description
   * Take note that the document has the grid that is asked for
   */
  show: () => void;

  /**
   * @description
   * End it
   *
   * @param isKept - Whether the grid the document has was kept, whose numbers the next one starts with then
   */
  end: (isKept: boolean) => void;
}
