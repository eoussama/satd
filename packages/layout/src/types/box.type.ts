import type { TColor } from "@satd/model";

import type { IRectangle } from "./rectangle.type.ts";



/**
 * @description
 * The box the game draws behind a text: one flat rectangle, with no texture and no border
 */
export interface IBox {

  /**
   * @description
   * The rectangle of the box. It is drawn as it is, also when it is turned around.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The color of the box, which is blended over what is behind it by its alpha
   */
  readonly color: TColor;
}
