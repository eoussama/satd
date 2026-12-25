import type { IPoint } from "@satd/viewport";



/**
 * @description
 * A turn of the wheel, as far as what it does to the canvas is read from it: the part of a browser's wheel event
 * that tells how far it turned and what was held. A wheel event is one, so it is given as it is.
 */
export interface IWheelTurn {

  /**
   * @description
   * How far the wheel turned sideways, in the unit deltaMode says
   */
  readonly deltaX: number;

  /**
   * @description
   * How far the wheel turned up or down, in the unit deltaMode says
   */
  readonly deltaY: number;

  /**
   * @description
   * The unit the deltas are in, as the browser numbers them: pixels, lines or pages
   */
  readonly deltaMode: number;

  /**
   * @description
   * Whether Control is held, which a browser also says of the pinch of a trackpad
   */
  readonly ctrlKey: boolean;

  /**
   * @description
   * Whether Command is held on an Apple keyboard, or the Windows key on another
   */
  readonly metaKey: boolean;

  /**
   * @description
   * Whether Shift is held
   */
  readonly shiftKey: boolean;
}

/**
 * @description
 * What a turn of the wheel does to the canvas: it zooms, pans, or both by nothing
 */
export interface IWheelMove {

  /**
   * @description
   * What the zoom is multiplied by, around the pointer, which is 1 when the turn does not zoom
   */
  readonly zoom: number;

  /**
   * @description
   * How far what is shown moves, in CSS pixels, which is nothing when the turn does not pan
   */
  readonly pan: IPoint;
}
