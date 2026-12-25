import type { ITextures } from "../types/index.ts";



/**
 * @description
 * No texture at all. Boxes need none, and so do the buttons the game has no picture of.
 * Whatever needs one is skipped, and reported.
 */
export const EMPTY_TEXTURES: ITextures = {
  sheets: new Map(),
  sprites: new Map(),
  previews: new Map(),
  buttons: new Map(),
};
