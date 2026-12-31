import type { IPaletteColor } from "@satd/model";



/**
 * @description
 * Props of the PaletteEntry component
 */
export interface IPaletteEntryProps {

  /**
   * @description
   * The id of the palette the color is in. It stays the same as another color of that is dragged, and the row is not drawn anew then.
   */
  palette: string;

  /**
   * @description
   * The color
   */
  color: IPaletteColor;

  /**
   * @description
   * Whether its page is open
   */
  isOn: boolean;

  /**
   * @description
   * Whether the Tab key stops at it. It does at one color of a palette, and the arrow keys go to the others.
   */
  isStop: boolean;
}
