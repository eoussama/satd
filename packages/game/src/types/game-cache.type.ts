import type { ITextureDictionary } from "@satd/assets";
import type { TFontSheet } from "@satd/fonts";
import type { ISheet, ISpritePicture } from "@satd/raster";

import type { IGameModels } from "./game-models.type.ts";
import type { ISourceFile } from "./source-file.type.ts";



/**
 * @description
 * What has been read of a game so far. Every reading takes one and gives a new one back, which holds what it added:
 * handing that to the next reading is what keeps a file from being read twice, and a texture from being decoded twice.
 * Only its files are worth storing. Everything else is made again from them,
 * so the sheets, the pictures and the models can be left out of one at any time to free the memory they take.
 */
export interface IGameCache {

  /**
   * @description
   * The files read so far, each under its place in the game's folder.
   * A file that was taken out of an archive is among them as if the archive were a folder,
   * under the place of the archive, a slash and its own name.
   */
  readonly files: ReadonlyMap<string, ISourceFile>;

  /**
   * @description
   * The texture dictionaries read so far, each under the place of its file in the game's folder.
   * Their textures are as the file stores them, as views on the bytes of the file.
   */
  readonly dictionaries: ReadonlyMap<string, ITextureDictionary>;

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

  /**
   * @description
   * What was made of the files for the model previews
   */
  readonly models: IGameModels;
}
