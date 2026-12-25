import type { TNullable } from "@eoussama/core";



/**
 * @description
 * The state of what is to be imported: the code the user pasted or opened, before anything of it is in the document.
 * It is for the session. It stays when its dialog is closed, for when that was not meant, and goes once it is imported.
 */
export interface IImportState {

  /**
   * @description
   * The code, with a line feed at the end of each line, which is how a field keeps a text. It is empty while there is none.
   */
  source: string;

  /**
   * @description
   * What the file the code came from is called, or null for code that was pasted or typed
   */
  file: TNullable<string>;

  /**
   * @description
   * Take code to import, in place of the code there was
   *
   * @param source - The code
   * @param file - What the file it came from is called, null unless given
   */
  take: (source: string, file?: TNullable<string>) => void;

  /**
   * @description
   * Change the code as the user edits it. It is of the file it came from still, unless nothing of it is left.
   *
   * @param source - The code
   */
  edit: (source: string) => void;

  /**
   * @description
   * Let go of the code
   */
  clear: () => void;
}
