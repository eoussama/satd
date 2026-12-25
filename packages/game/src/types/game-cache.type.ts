import type { TFontSheet } from "@satd/fonts";
import type { ISheet, ISpritePicture } from "@satd/raster";

import type { ISourceFile } from "./source-file.type.ts";



/**
 * @description
 * What has been read of a game so far. Every reading takes one and gives a new one back, which holds what it added:
 * handing that to the next reading is what keeps a file from being read twice, and a texture from being decoded twice.
 * Only its files are worth storing. What was decoded from them is made again from them,
 * so the sheets and the pictures can be left out of one at any time to free the memory they take.
 */
export interface IGameCache {

  /**
   * @description
   * The files read so far, each under its place in the game's folder
   */
  readonly files: ReadonlyMap<string, ISourceFile>;

  /**
   * @description
   * The font sheets decoded so far, each under its name
   */
  readonly sheets: ReadonlyMap<TFontSheet, ISheet>;

  /**
   * @description
   * The textures decoded so far as pictures, under the place of their dictionary in the game's folder,
   * and there each under its name with the letters a to z in capitals, which is how the game compares names
   */
  readonly pictures: ReadonlyMap<string, ReadonlyMap<string, ISpritePicture>>;
}
