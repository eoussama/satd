import type { TNullable } from "@eoussama/core";
import type { ITextureDictionary, TFontDictionaryKind } from "@satd/assets";
import type { IFontData, TFontSheet } from "@satd/fonts";
import type { ISheet, ISpritePicture, ITextures } from "@satd/raster";

import type { IGameCache } from "./game-cache.type.ts";
import type { IGameProblem } from "./game-problem.type.ts";
import type { ILibraryTexture } from "./library.type.ts";
import type { ISourceFile } from "./source-file.type.ts";



/**
 * @description
 * What every reading of a game gives, besides what was asked of it
 */
export interface IGameLoad {

  /**
   * @description
   * What has been read of the game so far: what was read before, and what this reading added
   */
  readonly cache: IGameCache;

  /**
   * @description
   * What could not be read, and why. What a problem costs is left out of what the reading gives, and nothing else is.
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What reading a file of a game gives
 */
export interface ILoadedFile extends IGameLoad {

  /**
   * @description
   * The file, or null if it could not be read
   */
  readonly file: TNullable<ISourceFile>;
}

/**
 * @description
 * What reading the widths of the glyphs of a game gives
 */
export interface ILoadedFontData extends IGameLoad {

  /**
   * @description
   * The widths, as the user's own data/fonts.dat gives them, or null if the file is missing
   * or is not one the game could use. Text is then laid out with widths that stand in for them.
   */
  readonly data: TNullable<IFontData>;

  /**
   * @description
   * Whether the widths are the stock ones, those of an unmodified game.
   * Widths that are not are used all the same: they are what the user's own game lays text out with,
   * and other players' games lay the same text out otherwise. It is false when there are no widths.
   */
  readonly isStock: boolean;
}

/**
 * @description
 * What reading a texture dictionary of a game gives
 */
export interface ILoadedDictionary extends IGameLoad {

  /**
   * @description
   * The dictionary, with its textures as the file stores them, or null if it could not be read
   */
  readonly dictionary: TNullable<ITextureDictionary>;
}

/**
 * @description
 * What decoding a texture of a dictionary of a game gives
 */
export interface IDecodedTexture<T> {

  /**
   * @description
   * What the texture was decoded to, or null if the dictionary has no such texture or it cannot be decoded
   */
  readonly value: TNullable<T>;

  /**
   * @description
   * What kept the texture from being decoded, if anything did
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What reading the font sheets of a game gives
 */
export interface ILoadedFontSheets extends IGameLoad {

  /**
   * @description
   * The sheets that were asked for, each under its name, as a paint reads them.
   * One that could not be read is not among them.
   */
  readonly sheets: ReadonlyMap<TFontSheet, ISheet>;

  /**
   * @description
   * What the user's models/fonts.txd is next to the stock one, going by its headers,
   * or null if it could not be read as a texture dictionary.
   * One that is not like the stock file is used all the same. One that lacks a sheet gives the other.
   */
  readonly kind: TNullable<TFontDictionaryKind>;
}

/**
 * @description
 * What reading a texture of a game as a picture gives
 */
export interface ILoadedPicture extends IGameLoad {

  /**
   * @description
   * The texture at full size, as a paint reads the texture of a sprite, or null if it could not be read
   */
  readonly picture: TNullable<ISpritePicture>;
}

/**
 * @description
 * What reading a sprite library of a game gives: what it holds, with nothing decoded
 */
export interface ILoadedLibrary extends IGameLoad {

  /**
   * @description
   * The place of the file the client reads the library from, in the game's folder, as the game writes it
   */
  readonly path: string;

  /**
   * @description
   * The textures a sprite can take from the library, in the order the file holds them.
   * It is empty if the library could not be read.
   */
  readonly textures: ReadonlyArray<ILibraryTexture>;
}

/**
 * @description
 * What reading the textures of a screen of TextDraws gives
 */
export interface ILoadedTextures extends IGameLoad {

  /**
   * @description
   * The textures the display list of the screen reads, as a paint takes them.
   * One that could not be read is not among them, and what needs it is skipped by the paint.
   */
  readonly textures: ITextures;
}

/**
 * @description
 * What holding the files that were kept of a game against the game's folder gives
 */
export interface IRefreshedGame extends IGameLoad {

  /**
   * @description
   * The files the folder now holds with other bytes than were kept, each by its place in the game's folder.
   * What was read of the game holds the new bytes of each, and nothing that was decoded from the old ones.
   */
  readonly changed: ReadonlyArray<string>;
}
