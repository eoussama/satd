import type { IRectangle } from "@satd/layout";
import type { TColor } from "@satd/model";



/**
 * @description
 * A rectangle of one color
 */
export interface IColoredRectangle {

  /**
   * @description
   * The rectangle, in pixels
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * Its color, which is solid
   */
  readonly color: TColor;
}

/**
 * @description
 * A bar of the HUD, such as the one of the health
 */
export interface IBarLayout {

  /**
   * @description
   * The rectangle of the whole bar, its black edge included, in pixels
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * What the bar is made of, in the order the game draws it: what is left, what is gone, and the four black edges over both
   */
  readonly pieces: ReadonlyArray<IColoredRectangle>;
}
