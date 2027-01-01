import type { TNullable } from "@eoussama/core";

import type { ITyped } from "../typing.type.ts";



/**
 * @description
 * What is said while a text is typed on the canvas
 */
export interface ITypingHint {

  /**
   * @description
   * What is said first, which is cut last
   */
  readonly first: string;

  /**
   * @description
   * What is said after it where there is room
   */
  readonly more: string;
}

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

  /**
   * @description
   * What the status bar says of it, or null while nothing is typed. It follows once a letter is on the screen, for no component to be in its way.
   */
  hint: TNullable<ITypingHint>;

  /**
   * @description
   * Take what the status bar says
   *
   * @param hint - What it says, or null for nothing
   */
  tell: (hint: TNullable<ITypingHint>) => void;
}
