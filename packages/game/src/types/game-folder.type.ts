import type { TNullable } from "@eoussama/core";

import type { TGamePart } from "../enums/index.ts";
import type { IGameFile } from "./game-file.type.ts";



/**
 * @description
 * One of the things the editor reads from a game folder, and how much of it the folder has
 */
export interface IGamePart {

  /**
   * @description
   * What it is
   */
  readonly part: TGamePart;

  /**
   * @description
   * The files of it the folder has, each by its path as the listing gives it
   */
  readonly found: ReadonlyArray<string>;

  /**
   * @description
   * The files of it the folder lacks, each by its place in the game's folder.
   * For the sprite libraries it holds the folder of libraries itself when not one file of it is there.
   */
  readonly missing: ReadonlyArray<string>;

  /**
   * @description
   * What is missing and what the editor does without it, in words to show a user.
   * It is null when nothing is missing.
   */
  readonly message: TNullable<string>;
}

/**
 * @description
 * The game folder found in a listing of files: where it is, and what it holds of the things the editor reads
 */
export interface IGameFolder {

  /**
   * @description
   * The path of the game's folder in the listing: its names as the listing first writes them, with a slash
   * between them whichever way the listing leans its own. It is empty when the listing starts in the game's folder,
   * as it does for a models or a data folder that was handed over on its own.
   * It is null when no folder of the listing is the game's: its files are then taken by their names alone.
   */
  readonly root: TNullable<string>;

  /**
   * @description
   * The files of the game's folder, each under its place in it: its path from the folder in small letters,
   * with a slash between its names. A file that was taken by its name alone is under the place the game
   * keeps a file of that name in. Of two files that have one place, the first of the listing is kept.
   */
  readonly files: ReadonlyMap<string, IGameFile>;

  /**
   * @description
   * Each thing the editor reads, in the order the editor needs them, with what the folder has of it
   */
  readonly parts: ReadonlyArray<IGamePart>;
}
