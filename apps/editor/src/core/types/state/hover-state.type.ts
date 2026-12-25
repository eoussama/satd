import type { TNullable } from "@eoussama/core";



/**
 * @description
 * The state of what the pointer is over: the one TextDraw it points at, on the canvas or in the list of layers.
 * It is a store of its own, since it changes as the pointer moves and only what shows the hover has to hear of it:
 * the row of the TextDraw in the list, and its frame on the canvas.
 */
export interface IHoverState {

  /**
   * @description
   * The id of the TextDraw the pointer is over, or null while it is over none
   */
  id: TNullable<string>;

  /**
   * @description
   * Take the TextDraw the pointer is over. The one it is already over tells no listener.
   *
   * @param id - The id of the TextDraw, or null when the pointer is over none
   */
  hover: (id: TNullable<string>) => void;
}
