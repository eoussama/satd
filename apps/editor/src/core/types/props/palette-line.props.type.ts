import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";

import type { IListedPalette } from "../palette.type.ts";



/**
 * @description
 * Props of the PaletteLine component
 */
export interface IPaletteLineProps {

  /**
   * @description
   * The color, or null for several that differ
   */
  color: TNullable<TColor>;

  /**
   * @description
   * What it follows, or null for a color that is free
   */
  named: TNullable<INamedColor>;

  /**
   * @description
   * The palettes there are
   */
  palettes: ReadonlyArray<IListedPalette>;

  /**
   * @description
   * Called to let go of what it follows and keep the color
   *
   * @param name - What the color it follows is called
   */
  onLetGo: (name: string) => void;
}
