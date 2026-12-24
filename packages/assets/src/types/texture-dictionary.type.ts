import type { ITexture } from "./texture.type.ts";



/**
 * @description
 * A texture dictionary: the textures of a TXD file, which is where the game keeps its fonts and its sprites
 */
export interface ITextureDictionary {

  /**
   * @description
   * Its textures, in the order the file holds them
   */
  readonly textures: ReadonlyArray<ITexture>;
}
