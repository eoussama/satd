import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";

import type { IFreshColor, IListedPalette } from "../palette.type.ts";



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
   * The color of the palette as it was only just made, whose name is asked for in the line, or null while none is
   */
  fresh: TNullable<IFreshColor>;

  /**
   * @description
   * Called once the name that was asked for was given or given up on
   *
   * @param isLeft - Whether it was by leaving its field for something else
   */
  onNamed: (isLeft: boolean) => void;

  /**
   * @description
   * Called to change the color of the palette wherever it is used
   */
  onChange: () => void;

  /**
   * @description
   * Called to let go of what it follows and keep the color
   *
   * @param name - What the color it follows is called
   */
  onLetGo: (name: string) => void;
}
