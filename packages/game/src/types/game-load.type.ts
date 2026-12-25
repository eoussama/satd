import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";

import type { IGameCache } from "./game-cache.type.ts";
import type { IGameProblem } from "./game-problem.type.ts";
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
