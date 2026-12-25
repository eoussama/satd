import type { TArchiveEntryKind } from "../enums/index.ts";



/**
 * @description
 * A file of an archive, as the directory of the archive tells it: what it is called, what it is and where it lies
 */
export interface IArchiveEntry {

  /**
   * @description
   * The name of the file without its extension, in the letter case the archive writes it in.
   * It is 19 characters at most, since an entry keeps 23 bytes for it, its dot and its extension.
   * The game finds a file by this name without regard to the case of the letters a to z.
   */
  readonly name: string;

  /**
   * @description
   * What the file is, by its extension
   */
  readonly kind: TArchiveEntryKind;

  /**
   * @description
   * Where the file starts in the archive, in bytes. It is a whole number of sectors.
   */
  readonly offset: number;

  /**
   * @description
   * How many bytes of the archive the file takes, a whole number of sectors.
   * The file itself is shorter by up to 2,047 bytes of filling, and says its own length.
   */
  readonly size: number;
}
