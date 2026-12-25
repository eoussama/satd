import type { ISize } from "@satd/viewport";



/**
 * @description
 * Props of the ScreenSize component
 */
export interface IScreenSizeProps {

  /**
   * @description
   * The target screen as it is, which the fields start with
   */
  screen: ISize;

  /**
   * @description
   * How wide the two fields are together, in CSS pixels: as wide as the button they stand in for was.
   * They are never narrower than they need to be to be typed in.
   */
  width: number;

  /**
   * @description
   * Called with the size that was typed when the user is done: on Enter, and when the focus leaves both fields
   *
   * @param size - The size as it was typed, in pixels, with the size the screen has for a field that holds no number
   * @param left - Whether the fields were left for something else, which has the focus now, rather than closed with Enter
   */
  onCommit: (size: ISize, left: boolean) => void;

  /**
   * @description
   * Called when the user gives up on the size, with Escape
   */
  onCancel: () => void;
}
