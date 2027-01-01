import type { TNullable } from "@eoussama/core";

import type { IWordColors } from "../words.type.ts";



/**
 * @description
 * The state of the words that are selected in a text, on the canvas or in the properties, and can be given a color
 */
export interface IWordsState {

  /**
   * @description
   * What the row of dots on the canvas shows, or null while no words are selected there
   */
  colors: TNullable<IWordColors>;

  /**
   * @description
   * Have the row on the canvas show something else
   *
   * @param colors - What it shows, or null for no row
   */
  show: (colors: TNullable<IWordColors>) => void;

  /**
   * @description
   * Takes the keys to the row of dots of the words that are selected, or null while none are
   */
  goTo: TNullable<() => void>;

  /**
   * @description
   * Offer the way to the row of dots of some words that are selected, in place of any other
   *
   * @param goTo - Takes the keys there
   */
  offer: (goTo: () => void) => void;

  /**
   * @description
   * Take back a way that was offered, unless another was offered since
   *
   * @param goTo - What was offered
   */
  retract: (goTo: () => void) => void;
}
