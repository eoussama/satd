import type { ISourceFile } from "./source-file.type.ts";



/**
 * @description
 * What has been read of a game so far. Every reading takes one and gives a new one back, which holds what it added:
 * handing that to the next reading is what keeps a file from being read twice.
 */
export interface IGameCache {

  /**
   * @description
   * The files read so far, each under its place in the game's folder
   */
  readonly files: ReadonlyMap<string, ISourceFile>;
}
