import type { ISourceFile } from "./source-file.type.ts";



/**
 * @description
 * What is kept of a game between visits: the files that were read of it, as the user's files hold them.
 * It is made of plain objects, an array and arrays of bytes, so a browser stores it as it is.
 * It is a cache. A browser may delete it, and the editor then asks for the files again.
 * See "Keeping the files between visits" in docs/assets.md.
 */
export interface IStoredGame {

  /**
   * @description
   * The version of the format it is stored in
   */
  readonly version: number;

  /**
   * @description
   * The files, each with its place in the game's folder, its size, the hash of its bytes and its bytes
   */
  readonly files: ReadonlyArray<ISourceFile>;
}
