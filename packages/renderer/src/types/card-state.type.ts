import type { TTextureAddress } from "@satd/raster";



/**
 * @description
 * What the game has set on the graphics card when it comes to a run of a display list, as far as the run hangs on it
 */
export interface ICardState {

  /**
   * @description
   * Whether the game blends by the alpha of a color, as the runs so far leave it
   */
  blending: boolean;

  /**
   * @description
   * How a texture is read past its own edge, as the frame leaves it set until the game sets it again after its screen fade
   */
  address: TTextureAddress;

  /**
   * @description
   * Whether a texture is read with the linear filter by what sets no filter of its own, or from the nearest texel alone
   */
  linear: boolean;
}
