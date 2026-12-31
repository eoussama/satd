import type { TColor } from "@satd/model";



/**
 * @description
 * Props of the ColorTracks component
 */
export interface IColorTracksProps {

  /**
   * @description
   * The color they show
   */
  color: TColor;

  /**
   * @description
   * Whether the color is solid whatever is picked, as what a screen is filled with is, so that nothing asks how opaque it is
   */
  isSolid?: boolean | undefined;

  /**
   * @description
   * Called when a drag over one of them begins: a change made little by little, that one undo is to take back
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
   * Called with a color picked in one go, with a key
   *
   * @param color - The color
   */
  onPick: (color: TColor) => void;

  /**
   * @description
   * Called to take a color from the canvas in place of making one, with the pipette. There is no pipette unless it is given.
   */
  onPipette?: (() => void) | undefined;
}
