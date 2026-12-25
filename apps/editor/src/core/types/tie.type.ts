import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What ties a project to the file it was opened from or saved to last, as the browser keeps it beside the project:
 * the way back to the file, and what the file held, which tells later whether either of the two has changed since
 */
export interface IFileTie {

  /**
   * @description
   * What the file is called, with its extension
   */
  readonly name: string;

  /**
   * @description
   * What the browser gave to write back to the file with, or null where it gives nothing of the kind,
   * in which case saving hands the file to the user anew
   */
  readonly handle: TNullable<FileSystemFileHandle>;

  /**
   * @description
   * When the file was last changed as far as the editor knows, in milliseconds since the first of January 1970
   */
  readonly modifiedAt: number;

  /**
   * @description
   * The hash of the text of the file when it was last read or written, which tells whether something else changed the file since
   */
  readonly text: string;

  /**
   * @description
   * The hash of the project the file held then, apart from where it is looked at from, which tells whether the project has changed since
   */
  readonly content: string;
}
