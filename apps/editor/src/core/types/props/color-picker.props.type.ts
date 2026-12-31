import type { IColorFollowing } from "../palette.type.ts";
import type { TGoalMaker } from "../sample.type.ts";
import type { IColorTracksProps } from "./color-tracks.props.type.ts";



/**
 * @description
 * Props of the ColorPicker component
 */
export interface IColorPickerProps extends Omit<IColorTracksProps, "onPipette"> {

  /**
   * @description
   * Whether what the color is of has several, so that the one the picker shows is only where it starts
   */
  isMixed?: boolean;

  /**
   * @description
   * What the color has to do with palettes. The picker shows nothing of them unless it is given.
   */
  following?: IColorFollowing | undefined;

  /**
   * @description
   * Tells what a color is for that is taken from the canvas in place of making one. There is no pipette for it unless it is given.
   */
  toGoal?: TGoalMaker | undefined;

  /**
   * @description
   * Called to take a color from the canvas, for the color of the picker or for one of a palette that is changed in it
   *
   * @param toGoal - Tells what it is for
   */
  onTake?: ((toGoal: TGoalMaker) => void) | undefined;
}
