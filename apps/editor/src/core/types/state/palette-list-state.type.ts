import type { TNullable } from "@eoussama/core";

import type { IFreshColor } from "../palette.type.ts";



/**
 * @description
 * A color of a palette whose page is open beside the list of palettes
 */
export interface IPalettePage {

  /**
   * @description
   * The id of the palette
   */
  readonly palette: string;

  /**
   * @description
   * The id of the color in it
   */
  readonly color: string;

  /**
   * @description
   * The color as it was only just made, whose name has the keys first, or null for one that was there
   */
  readonly fresh: TNullable<IFreshColor>;
}

/**
 * @description
 * A palette that is given a name in the list
 */
export interface IPaletteRenaming {

  /**
   * @description
   * The id of the palette
   */
  readonly id: string;

  /**
   * @description
   * What tells the step that made it, whose name is of the same step, or null for one that was there
   */
  readonly mergeKey: TNullable<string>;
}

/**
 * @description
 * State management interface for the list of palettes
 */
export interface IPaletteListState {

  /**
   * @description
   * The ids of the palettes that are open in the list, each with its colors under it
   */
  opened: ReadonlySet<string>;

  /**
   * @description
   * The palette that is given a name there, or null while none is
   */
  renaming: TNullable<IPaletteRenaming>;

  /**
   * @description
   * The color whose page is open, or null while none is
   */
  page: TNullable<IPalettePage>;

  /**
   * @description
   * Open a palette in the list, or close it
   *
   * @param id - The id of the palette
   * @param isOpen - Whether it is open from now on
   */
  fold: (id: string, isOpen: boolean) => void;

  /**
   * @description
   * Give a palette a name in the list, or be done with that
   *
   * @param renaming - The palette, or null once it is done
   */
  rename: (renaming: TNullable<IPaletteRenaming>) => void;

  /**
   * @description
   * Open the page of a color, or close the one that is open
   *
   * @param page - The color, or null to close it
   */
  show: (page: TNullable<IPalettePage>) => void;
}
