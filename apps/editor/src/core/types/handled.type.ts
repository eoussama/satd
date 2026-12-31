import type { ITextDraw } from "@satd/model";
import type { THandle } from "@satd/snap";
import type { IRect } from "@satd/viewport";



/**
 * @description
 * What the handles on the canvas act on
 */
export interface IHandled {

  /**
   * @description
   * The TextDraws, in the order of the document
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The rectangle the handles are on, in world units
   */
  readonly rect: IRect;

  /**
   * @description
   * The handles there are, clockwise from the top left corner
   */
  readonly handles: ReadonlyArray<THandle>;

  /**
   * @description
   * Whether all of it is scaled together, as several are, and not one TextDraw resized
   */
  readonly isScaled: boolean;
}
