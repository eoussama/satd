import type { TNullable } from "@eoussama/core";
import type { IPalette, IPaletteColor } from "@satd/model";



/**
 * @description
 * Props of the PaletteSwatches component
 */
export interface IPaletteSwatchesProps {

  /**
   * @description
   * The palette
   */
  palette: IPalette;

  /**
   * @description
   * The id of the color in it that is followed, or null while none of it is
   */
  followed: TNullable<string>;

  /**
   * @description
   * Whether there is a way to put the color there is into the palette, which there is not where that has this very color
   */
  canAdd: boolean;

  /**
   * @description
   * Called with the color that is picked. It stays the very same from one render to the next, as the other one does: the colors are not drawn anew with every move of a drag.
   *
   * @param palette - The palette
   * @param color - The color
   */
  onPick: (palette: IPalette, color: IPaletteColor) => void;

  /**
   * @description
   * Called to put the color there is into the palette
   *
   * @param palette - The palette
   */
  onAdd: (palette: IPalette) => void;
}
