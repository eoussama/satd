import type { TNullable } from "@eoussama/core";
import type { IPalette, IPaletteColor } from "@satd/model";

import type { IFreshColor } from "../palette.type.ts";
import type { TGoalMaker } from "../sample.type.ts";



/**
 * @description
 * Props of the PaletteColor component
 */
export interface IPaletteColorProps {

  /**
   * @description
   * The palette the color is in, as the project has it, or the browser where the project does not use it
   */
  palette: IPalette;

  /**
   * @description
   * The color
   */
  color: IPaletteColor;

  /**
   * @description
   * The color as it was only just made, whose name has the keys first, or null for one that was there
   */
  fresh?: TNullable<IFreshColor>;

  /**
   * @description
   * Called to go back to what the page took the place of. There is no way back unless it is given.
   */
  onBack?: () => void;

  /**
   * @description
   * Called once the color was taken out of its palette, which the page is gone with
   */
  onDelete: () => void;

  /**
   * @description
   * Called to take a color from the canvas for it. There is no pipette unless it is given, as where there is no canvas.
   *
   * @param toGoal - Tells what the color is for
   */
  onTake?: ((toGoal: TGoalMaker) => void) | undefined;
}
