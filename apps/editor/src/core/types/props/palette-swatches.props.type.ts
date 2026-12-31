import type { TNullable } from "@eoussama/core";
import type { INamedColor, IPalette, IPaletteColor } from "@satd/model";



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
   * What the color follows that one is picked for, or null while it follows nothing
   */
  named: TNullable<INamedColor>;

  /**
   * @description
   * Called with the color that is picked
   *
   * @param color - The color
   */
  onPick: (color: IPaletteColor) => void;
}
