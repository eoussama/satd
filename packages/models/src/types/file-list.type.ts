import type { TListedFileKind } from "../enums/index.ts";



/**
 * @description
 * A file one of the game's two lists names, and what the game does with it
 */
export interface IListedFile {

  /**
   * @description
   * What the file is, by the word its line starts with
   */
  readonly kind: TListedFileKind;

  /**
   * @description
   * The path of the file as the list writes it: from the game's folder, with backslashes between its names
   */
  readonly path: string;
}

/**
 * @description
 * What one of the game's two lists of files holds: data/default.dat or data/gta.dat
 */
export interface IFileList {

  /**
   * @description
   * The files the list names, in the order of its lines, which is the order the game takes them in
   */
  readonly files: ReadonlyArray<IListedFile>;
}
