import type { TColor } from "@satd/model";

import type { TButton } from "../enums/index.ts";
import type { IRectangle } from "./rectangle.type.ts";



/**
 * @description
 * The picture of a button as the game draws it where a button token stands
 */
export interface IPlacedButton {

  /**
   * @description
   * The rectangle the picture is drawn in. Its left edge is where the pen stood.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The button whose picture is drawn
   */
  readonly button: TButton;

  /**
   * @description
   * The color the picture is drawn in: white, with the alpha the text has at that point
   */
  readonly color: TColor;
}
