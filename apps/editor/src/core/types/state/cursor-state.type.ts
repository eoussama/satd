import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";



/**
 * @description
 * The state of the cursor over the stage. It is apart from the view, since it changes with every move of the pointer
 * and only what shows where the pointer is has to hear of it: the marks on the rulers and the status bar.
 */
export interface ICursorState {

  /**
   * @description
   * Where the pointer is over the stage, in CSS pixels from the stage's top left corner, or null while it is not over it
   */
  position: TNullable<IPoint>;

  /**
   * @description
   * Take where the pointer is. A place it is already at tells no listener.
   *
   * @param position - Where the pointer is over the stage, or null when it has left it
   */
  move: (position: TNullable<IPoint>) => void;
}
