/**
 * @description
 * What the command menu keeps from one time it is opened to the next
 */
export interface IMenuState {

  /**
   * @description
   * The ids of what was used last, the latest first
   */
  readonly used: ReadonlyArray<string>;

  /**
   * @description
   * What a sprite names each texture of the user's own game with, as far as its libraries were read by now
   */
  readonly sprites: ReadonlyArray<string>;

  /**
   * @description
   * Take note that something was used, and keep it in the browser
   *
   * @param id - The id of the item
   */
  readonly use: (id: string) => void;

  /**
   * @description
   * Take the textures that are known of the user's own game by now
   *
   * @param sprites - What a sprite names each with
   */
  readonly know: (sprites: ReadonlyArray<string>) => void;
}
