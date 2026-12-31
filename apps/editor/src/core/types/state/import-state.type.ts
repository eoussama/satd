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
   * Where the caret is in the code, counted in characters from its start, for the field that takes the place of the one it was typed in
   * while what a field is made with was on its way. It is 0 once that has it.
   */
  caret: number;

  /**
   * @description
   * What the file the code came from is called, or null for code that was pasted or typed
   */
  file: TNullable<string>;

  /**
   * @description
   * Whether the names the code has for its colors are kept, as a palette of the project. Each code is asked about anew.
   */
  asPalette: boolean;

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
   * @param caret - Where the caret is in it, given by a field that another one takes the place of
   */
  edit: (source: string, caret?: number) => void;

  /**
   * @description
   * Keep the names the code has for its colors, or take their values alone
   *
   * @param asPalette - Whether the names are kept
   */
  setAsPalette: (asPalette: boolean) => void;

  /**
   * @description
   * Let go of the code
   */
  clear: () => void;
}
