import type { ISheet, ISpritePicture, ITextures } from "@satd/raster";

import type { ITexture, ITextureTable } from "../../src/types/texture.type.ts";
import type { ITexels } from "../doubles/shader.double.ts";

import { isNil } from "@eoussama/core";



/**
 * @description
 * The textures of a screen as the graphics card would hold them, with the texels of each
 */
export interface IHeldTextures {

  /**
   * @description
   * The textures, each under the name the commands of a display list use for it
   */
  readonly table: ITextureTable;

  /**
   * @description
   * The texels of each texture
   */
  readonly sources: Map<ITexture, ITexels>;
}

/**
 * @description
 * Make a font sheet that is white throughout from the alpha of its texels
 *
 * @param width - How many texels wide it is
 * @param height - How many texels tall it is
 * @param alpha - The alpha of its texels, row by row from the top left
 * @returns The sheet
 */
export function sheetOf(width: number, height: number, alpha: ReadonlyArray<number>): ISheet {
  return { width, height, alpha: Uint8Array.from(alpha), pixels: null };
}

/**
 * @description
 * Make a picture from its texels
 *
 * @param width - How many texels wide it is
 * @param height - How many texels tall it is
 * @param pixels - Its texels row by row from the top left, 4 numbers each: red, green, blue and alpha
 * @param hasAlpha - Whether the game flags it as having alpha, which it does if not given
 * @returns The picture
 */
export function pictureOf(width: number, height: number, pixels: ReadonlyArray<number>, hasAlpha: boolean = true): ISpritePicture {
  return { width, height, pixels: Uint8Array.from(pixels), hasAlpha };
}

/**
 * @description
 * Stand in for the graphics card holding the textures of a screen: each gets a texture of its own,
 * under the name it is handed in under, and its texels are kept for a paint that stands in for the shader
 *
 * @param textures - The textures, as a software paint takes them
 * @returns The textures as the graphics card would hold them
 */
export function holdTextures(textures: ITextures): IHeldTextures {
  const sources = new Map<ITexture, ITexels>();
  const hold = (width: number, height: number, data: Uint8Array, channels: number, hasAlpha: boolean): ITexture => {
    const texture: ITexture = { handle: {}, width, height, isAlphaMap: channels === 1, hasAlpha };

    sources.set(texture, { data, channels });

    return texture;
  };
  const holdSheet = (sheet: ISheet): ITexture => isNil(sheet.pixels) ? hold(sheet.width, sheet.height, sheet.alpha, 1, true) : hold(sheet.width, sheet.height, sheet.pixels, 4, true);

  return {
    sources,
    table: {
      sheets: new Map([...textures.sheets].map(([name, sheet]) => [name, holdSheet(sheet)])),
      sprites: new Map([...textures.sprites].map(([name, picture]) => [name, hold(picture.width, picture.height, picture.pixels, 4, picture.hasAlpha)])),
      previews: new Map([...textures.previews].map(([name, picture]) => [name, hold(picture.width, picture.height, picture.pixels, 4, true)])),
      buttons: new Map([...textures.buttons].map(([name, picture]) => [name, hold(picture.width, picture.height, picture.pixels, 4, true)])),
    },
  };
}
