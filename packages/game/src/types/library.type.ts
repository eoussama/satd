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

/**
 * @description
 * A texture of a sprite library, as far as its header tells of it: nothing of it is decoded
 */
export interface ILibraryTexture {

  /**
   * @description
   * The name of the texture, which is what a sprite writes after its colon
   */
  readonly name: string;

  /**
   * @description
   * How many pixels wide it is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall it is
   */
  readonly height: number;

  /**
   * @description
   * Whether the game takes it to have alpha. A sprite of a texture that has none is painted solid
   * whenever the game does not blend by the alpha of a color, as it does not right after a box.
   */
  readonly hasAlpha: boolean;
}
