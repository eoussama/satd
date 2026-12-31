import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";



/**
 * @description
 * What became of a palette
 */
export interface IPaletteChange {

  /**
   * @description
   * What it was, or null for one that was not there
   */
  readonly before: TNullable<IPalette>;

  /**
   * @description
   * What it is, or null for one that is gone
   */
  readonly after: TNullable<IPalette>;

  /**
   * @description
   * How many of the palettes of the browser stand before it, so that one that comes back stands where it did
   */
  readonly index: number;
}
