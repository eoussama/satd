/**
 * @description
 * A chunk of a RenderWare file: what it is, and where its content lies in the bytes of the file
 */
export interface IChunk {

  /**
   * @description
   * What the chunk is.
   * A file made by a tool can hold types the game's files do not, so it is any number.
   */
  readonly type: number;

  /**
   * @description
   * The RenderWare version that wrote the chunk, in the form the game compares: 0x36003 is 3.6.0.3
   */
  readonly version: number;

  /**
   * @description
   * Where the content of the chunk starts, right after its header
   */
  readonly start: number;

  /**
   * @description
   * Where the content of the chunk ends, which is where the next chunk starts
   */
  readonly end: number;
}
