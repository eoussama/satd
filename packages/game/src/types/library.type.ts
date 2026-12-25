/**
 * @description
 * A sprite library a game folder has: a texture dictionary a sprite can take a texture from
 */
export interface ILibraryFile {

  /**
   * @description
   * The name of the library, which is what a sprite writes before its colon.
   * For a file of the folder of libraries it is the name of the file without its extension, as the file writes it.
   */
  readonly name: string;

  /**
   * @description
   * The path of its file, as the listing gives it
   */
  readonly path: string;

  /**
   * @description
   * How long its file is, in bytes
   */
  readonly size: number;
}
