import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";



/**
 * @description
 * Props of the ColorDot component
 */
export interface IColorDotProps {

  /**
   * @description
   * The color, or null for several that differ
   */
  color: TNullable<TColor>;

  /**
   * @description
   * What else it is styled with, such as how large it is, or a corner for a color that is of no palette
   */
  className?: string;
}
