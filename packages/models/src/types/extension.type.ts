import type { IChunk } from "@satd/assets";



/**
 * @description
 * An extension of a RenderWare file: a run of additions, each a chunk with an ordinary header
 */
export interface IExtension {

  /**
   * @description
   * Where the extension ends, which is where what follows it starts
   */
  readonly end: number;

  /**
   * @description
   * The additions the extension holds, in order, of any type
   */
  readonly chunks: ReadonlyArray<IChunk>;
}
