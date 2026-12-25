import type { IArchiveEntry } from "./archive-entry.type.ts";



/**
 * @description
 * An archive of the game, which is where it packs its models and their texture dictionaries: what its directory lists.
 * The files themselves are not part of it. Each is read from the archive when it is needed.
 */
export interface IArchive {

  /**
   * @description
   * The files the game takes from the archive, in the order of the directory.
   * An entry the game skips is left out: one whose name has no dot, or has an extension the game does not know.
   */
  readonly entries: ReadonlyArray<IArchiveEntry>;
}
