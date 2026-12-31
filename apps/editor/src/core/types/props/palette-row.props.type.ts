import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";

import type { IListedPalette } from "../palette.type.ts";



/**
 * @description
 * Props of the PaletteRow component
 */
export interface IPaletteRowProps {

  /**
   * @description
   * The palette, and how it stands to those of the browser
   */
  listed: IListedPalette;

  /**
   * @description
   * Whether its colors show under it
   */
  isOpen: boolean;

  /**
   * @description
   * Whether it is given a name
   */
  isRenaming: boolean;

  /**
   * @description
   * The id of its color whose page is open, or null while none is
   */
  shown: TNullable<string>;

  /**
   * @description
   * Called to take the palette out
   *
   * @param palette - The palette
   */
  onDelete: (palette: IPalette) => void;
}
