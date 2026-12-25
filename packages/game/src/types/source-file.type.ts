/**
 * @description
 * A file of the game once it has been read: its bytes as the user's file holds them, and what tells them from others.
 * It is plain data that a browser can store as it is. Nothing decoded from the bytes is kept with them,
 * since decoding is fast enough to repeat and the bytes are what a later reader will want.
 * See "Keeping the files between visits" in docs/assets.md.
 */
export interface ISourceFile {

  /**
   * @description
   * Its place in the game's folder: its path from the folder in small letters, with a slash between its names
   */
  readonly path: string;

  /**
   * @description
   * How long it is, in bytes
   */
  readonly size: number;

  /**
   * @description
   * The SHA-256 of its bytes, as 64 hexadecimal digits in small letters.
   * With the size it tells whether the user's file has changed since it was read.
   */
  readonly hash: string;

  /**
   * @description
   * Its bytes, in a buffer that holds nothing else
   */
  readonly bytes: Uint8Array;
}
