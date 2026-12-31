import type { TColor } from "@satd/model";



/**
 * @description
 * Props of the ColorPicker component
 */
export interface IColorPickerProps {

  /**
   * @description
   * The color the picker shows
   */
  color: TColor;

  /**
   * @description
   * Called when a drag over the picker begins: a change made little by little, that one undo is to take back
   */
  onStart: () => void;

  /**
   * @description
   * Called with the color a drag is at, as it moves on
   *
   * @param color - The color
   */
  onChange: (color: TColor) => void;

  /**
   * @description
   * Called when a drag ends
   *
   * @param keep - Whether what it changed is kept, which it is not when the pointer is taken away
   */
  onEnd: (keep: boolean) => void;

  /**
   * @description
   * Called with a color picked in one go: with a key, or from one of the game's colors
   *
   * @param color - The color
   */
  onPick: (color: TColor) => void;

  /**
   * @description
   * Called to take a color from the canvas in place of the picker, with the pipette or with its shortcut. There is no pipette unless it is given.
   */
  onPipette?: (() => void) | undefined;
}
