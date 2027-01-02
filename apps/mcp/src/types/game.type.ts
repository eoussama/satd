import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IDisplayList } from "@satd/layout";
import type { ITextures } from "@satd/raster";



/**
 * @description
 * What a screen is drawn from
 */
export interface IDrawnFrom {

  /**
   * @description
   * What the game paints it from
   */
  readonly textures: ITextures;

  /**
   * @description
   * What is not as a player sees it, and why, each in a sentence
   */
  readonly notes: ReadonlyArray<string>;
}

/**
 * @description
 * What the server draws with: the files of the person's own game, or what stands in for them
 */
export interface IGameSource {

  /**
   * @description
   * The folder of the game, or null where none was given or the one that was is not the game's
   */
  readonly folder: TNullable<string>;

  /**
   * @description
   * What is wrong with the folder that was given, or null where nothing is
   */
  readonly problem: TNullable<string>;

  /**
   * @description
   * How wide the letters are
   */
  readonly data: IFontData;

  /**
   * @description
   * Get what a screen is painted from
   *
   * @param list - What the game paints of it
   * @returns A promise that settles with that
   */
  readonly draw: (list: IDisplayList) => Promise<IDrawnFrom>;
}
