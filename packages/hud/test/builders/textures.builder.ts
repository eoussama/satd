import type { ISpritePicture, ITextures } from "@satd/raster";

import { EFontSheet } from "@satd/fonts";



/**
 * @description
 * Create a texture of one color throughout
 *
 * @param pixel - Its red, green, blue and alpha
 * @returns The texture
 */
export function createFlatPicture(pixel: readonly [red: number, green: number, blue: number, alpha: number]): ISpritePicture {
  return { width: 1, height: 1, pixels: Uint8Array.from(pixel), hasAlpha: true };
}

/**
 * @description
 * Create the textures a paint of the HUD reads: two sheets that are solid throughout, and the sprites that are given
 *
 * @param sprites - The sprites, by the library and the texture each is named by
 * @returns The textures
 */
export function createTextures(sprites: Readonly<Record<string, ISpritePicture>> = {}): ITextures {
  const sheet = { width: 1, height: 1, alpha: Uint8Array.of(255), pixels: null };

  return {
    sheets: new Map([[EFontSheet.FONT1, sheet], [EFontSheet.FONT2, sheet]]),
    sprites: new Map(Object.entries(sprites)),
    previews: new Map(),
    buttons: new Map(),
  };
}
