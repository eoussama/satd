import type { TNullable } from "@eoussama/core";
import type { IPalette, IPaletteColor } from "@satd/model";

import type { IFreshColor } from "../palette.type.ts";



/**
 * @description
 * Props of the ColorName component
 */
export interface IColorNameProps {

  /**
   * @description
   * The palette the color is in
   */
  palette: IPalette;

  /**
   * @description
   * The color
   */
  color: IPaletteColor;

  /**
   * @description
   * The color as it was only just made, whose first name is of the same step, or null for one that was there
   */
  fresh?: TNullable<IFreshColor>;

  /**
   * @description
   * Whether the field has the keys first in what it is in
   */
  isFirst?: boolean;

  /**
   * @description
   * Called once the name was given or given up on, for a field that is there for that alone. Any other stays.
   *
   * @param isLeft - Whether it was by leaving the field for something else
   */
  onClose?: (isLeft: boolean) => void;
}
