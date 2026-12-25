/**
 * @description
 * A file of a listing: one of the files a user handed over, by picking a folder, dropping one or choosing files.
 * Nothing of it is read until it is asked for.
 */
export interface IGameFile {

  /**
   * @description
   * The path of the file as the browser gives it: from what the user picked, the name of a picked folder included,
   * in any letter case, with slashes or backslashes between its names.
   * A file that was handed over on its own has its name alone.
   */
  readonly path: string;

  /**
   * @description
   * How long the file is, in bytes
   */
  readonly size: number;

  /**
   * @description
   * Read bytes of the file: all of it when nothing is given, or a part of it.
   * The first number is where the part starts, which is the start of the file when left out.
   * The second is how many bytes it holds, which is the rest of the file when left out.
   * A part matters for the archives of models, which are far too long to read whole.
   */
  readonly read: (offset?: number, length?: number) => Promise<Uint8Array>;
}
