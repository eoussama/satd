import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A kind of file the editor opens and saves, as a file picker is told of it
 */
export interface IFileKind {

  /**
   * @description
   * What files of the kind are called in a picker, such as "SATD project"
   */
  readonly description: string;

  /**
   * @description
   * What the name of a file of the kind ends with, from its first dot, such as ".satd.json"
   */
  readonly extension: string;

  /**
   * @description
   * What files of the kind are to a browser, such as "application/json"
   */
  readonly mime: string;

  /**
   * @description
   * What the name of a file of the kind ends with too when it comes from elsewhere, such as ".txt", if anything. None is saved under it.
   */
  readonly loose?: string;

  /**
   * @description
   * The other kinds of file that are opened where one of this kind is, if any. None is saved as one of them there.
   */
  readonly also?: ReadonlyArray<IFileKind>;
}

/**
 * @description
 * A file the user handed the editor: picked, dropped on the window, or launched with. Nothing of it is read yet.
 */
export interface IHandedFile {

  /**
   * @description
   * The file
   */
  readonly file: File;

  /**
   * @description
   * What the browser gave to write back to the file with, or null where it gives nothing of the kind
   */
  readonly handle: TNullable<FileSystemFileHandle>;
}

/**
 * @description
 * A file the user handed the editor, as it was read
 */
export interface IOpenedFile {

  /**
   * @description
   * What the file is called, with its extension
   */
  readonly name: string;

  /**
   * @description
   * What the file holds, as text
   */
  readonly text: string;

  /**
   * @description
   * When the file was last changed, in milliseconds since the first of January 1970
   */
  readonly modifiedAt: number;

  /**
   * @description
   * What the browser gave to write back to the file with, or null where it gives nothing of the kind
   */
  readonly handle: TNullable<FileSystemFileHandle>;
}

/**
 * @description
 * A file the editor saved
 */
export interface ISavedFile {

  /**
   * @description
   * What the file is called, with its extension
   */
  readonly name: string;

  /**
   * @description
   * When the file was written, in milliseconds since the first of January 1970
   */
  readonly modifiedAt: number;

  /**
   * @description
   * What the browser gave to write to the file again with, or null where the file was downloaded
   */
  readonly handle: TNullable<FileSystemFileHandle>;
}
