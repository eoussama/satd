import type { IFrameState } from "./frame-state.type.ts";



/**
 * @description
 * How the graphics card is set as the game reaches a command of a display list, which what it painted before leaves so
 */
export interface ICardState extends IFrameState {

  /**
   * @description
   * Whether a texture is read between its texels with the linear filter, or from the nearest texel alone.
   * The game's 2D pass, the font code and the client all set the linear filter. The pass the game runs
   * after its screen fade sets the other one, until the font code next draws glyphs.
   */
  readonly linear: boolean;
}
