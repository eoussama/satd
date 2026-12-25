import type { IFrameState } from "../types/index.ts";

import { ETextureAddress } from "../enums/index.ts";



/**
 * @description
 * How the game's own drawing leaves the graphics card on a frame that shows the HUD, which is nearly every frame:
 * it blends by the alpha of a color, since its own 2D pass printed text, and it holds the read of a texture
 * at the texture's edge.
 */
export const DEFAULT_FRAME_STATE: IFrameState = {
  blending: true,
  address: ETextureAddress.CLAMP,
};
