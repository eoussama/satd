import type { TNullable } from "@eoussama/core";



/**
 * @description
 * The state of what the pointer is over: the one TextDraw it points at, on the canvas or in the list of layers, or the group a click there takes as one.
 * It is a store of its own, since it changes as the pointer moves and only what shows the hover has to hear of it:
 * the row of it in the list, and its frame on the canvas.
 */
export interface IHoverState {

  /**
   * @description
   * The id of the TextDraw the pointer is over, or null while it is over none
   */
  id: TNullable<string>;

  /**
   * @description
   * The id of the group the pointer is over as one, or null while it is over none. Then it is over no TextDraw.
   */
  group: TNullable<string>;

  /**
   * @description
   * Take what the pointer is over. What it is already over tells no listener.
   *
   * @param id - The id of the TextDraw, or null when the pointer is over none
   * @param group - The id of the group in place of a TextDraw, none unless given
   */
  hover: (id: TNullable<string>, group?: TNullable<string>) => void;
}
