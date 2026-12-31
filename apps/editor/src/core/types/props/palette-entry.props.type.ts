import type { IPalette, IPaletteColor } from "@satd/model";



/**
 * @description
 * Props of the PaletteEntry component
 */
export interface IPaletteEntryProps {

  /**
   * @description
   * The palette the color is in
   */
  palette: Pick<IPalette, "id">;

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
