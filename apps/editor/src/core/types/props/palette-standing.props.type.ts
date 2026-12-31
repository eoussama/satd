import type { IListedPalette } from "../palette.type.ts";



/**
 * @description
 * Props of the PaletteStanding component
 */
export interface IPaletteStandingProps {

  /**
   * @description
   * The palette, and how it stands to those of the browser
   */
  listed: IListedPalette;

  /**
   * @description
   * The id of what is said, for the row of the palette to be described by
   */
  id: string;
}
