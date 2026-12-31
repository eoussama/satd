/**
 * @description
 * The picture a project is laid over, as the browser keeps it: the file the user chose, as it was given.
 * It is kept beside the project and is no part of it, so a project file holds no picture.
 */
export interface IPictureRecord {

  /**
   * @description
   * What the file of the picture was called
   */
  readonly name: string;

  /**
   * @description
   * The kind of picture the file is, as a browser names it, such as image/png
   */
  readonly type: string;

  /**
   * @description
   * The bytes of the file
   */
  readonly bytes: Uint8Array<ArrayBuffer>;
}

/**
 * @description
 * The picture of the user's own that new projects are laid over, as it is shown where it is chosen
 */
export interface INewPicture {

  /**
   * @description
   * What the file of the picture was called
   */
  readonly name: string;

  /**
   * @description
   * Where the page has it from, for as long as it shows
   */
  readonly url: string;
}
