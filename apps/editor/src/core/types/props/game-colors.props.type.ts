import type { TColor } from "@satd/model";



/**
 * @description
 * Props of the GameColors component
 */
export interface IGameColorsProps {

  /**
   * @description
   * The color there is, which is marked where it is one of the game's
   */
  color: TColor;

  /**
   * @description
   * Called with the color that is picked
   *
   * @param color - The color
   */
  onPick: (color: TColor) => void;
}
