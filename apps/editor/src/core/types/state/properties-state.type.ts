import type { TNullable } from "@eoussama/core";

import type { TAsk } from "../../enums/ask.enum.ts";



/**
 * @description
 * The state of the properties panel that is no setting: what was asked of it from elsewhere, such as from the canvas
 */
export interface IPropertiesState {

  /**
   * @description
   * What the panel was asked for and has not come up with yet, or null while there is nothing
   */
  asked: TNullable<TAsk>;

  /**
   * @description
   * How many times the panel was asked for something, which tells one time from another
   */
  count: number;

  /**
   * @description
   * Ask the panel for a way to change what a TextDraw shows: a field to take the caret, or a picker to open.
   * It does as soon as it shows, also when the panel has yet to open.
   *
   * @param what - What is asked for
   */
  ask: (what: TAsk) => void;

  /**
   * @description
   * Take note that what was asked for is there
   */
  answer: () => void;
}
