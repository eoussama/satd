import type { TWordColor } from "../../enums/word-color.enum.ts";
import type { IWordColors } from "../words.type.ts";



/**
 * @description
 * Props of the ColorDots component
 */
export interface IColorDotsProps {

  /**
   * @description
   * What the words have that are selected
   */
  colors: IWordColors;

  /**
   * @description
   * What is said under the row, by the id of the element that says it, for whoever does not see it
   */
  describedBy?: string;

  /**
   * @description
   * Whether the Tab key stops at the row, which it does unless given
   */
  isStop?: boolean;

  /**
   * @description
   * The side of the row its tooltips open on, which is over it unless given
   */
  side?: "bottom" | "top";

  /**
   * @description
   * The classes the row is placed with
   */
  className?: string;

  /**
   * @description
   * Called with the dot that is pressed
   *
   * @param dot - The dot
   */
  onPick: (dot: TWordColor) => void;

  /**
   * @description
   * Called as the Escape key leaves the row for the text
   */
  onLeave: () => void;

  /**
   * @description
   * Called as something in the text is to be undone or done again from the row
   *
   * @param isRedo - Whether it is to be done again
   */
  onTravel: (isRedo: boolean) => void;
}
