import type { TNullable } from "@eoussama/core";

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
