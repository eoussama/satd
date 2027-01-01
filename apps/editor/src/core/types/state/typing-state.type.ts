import type { TNullable } from "@eoussama/core";

import type { ITyped } from "../typing.type.ts";



/**
 * @description
 * The state of what is typed right on the canvas
 */
export interface ITypingState {

  /**
   * @description
   * The text that is typed, or null while none is
   */
  typed: TNullable<ITyped>;

  /**
   * @description
   * Take what is typed now, or that nothing is anymore
   *
   * @param typed - The text, or null
   */
  show: (typed: TNullable<ITyped>) => void;
}
