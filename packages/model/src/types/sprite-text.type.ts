/**
 * @description
 * The text of a sprite, library:texture, taken apart the way the client takes it apart
 */
export interface ISpriteText {

  /**
   * @description
   * The library: what stands before the first colon of the text
   */
  readonly library: string;

  /**
   * @description
   * The texture: everything after the first colon, further colons included
   */
  readonly texture: string;

  /**
   * @description
   * The name the game keeps the library's texture dictionary under, and looks for one it already has by.
   * It is the first 10 characters of the library's name, or the whole name of one of the client's own three.
   * Two libraries that start with the same 10 characters are one dictionary to the game.
   */
  readonly dictionary: string;
}
