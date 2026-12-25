import type { ISkip } from "@satd/raster";



/**
 * @description
 * What writing a display list into the buffers of a frame gives
 */
export interface IEncoding {

  /**
   * @description
   * How many quads were written. A command that covers no pixel of the screen writes none,
   * and the picture of a button that is read from the nearest texel writes one for each texel it shows.
   */
  readonly quads: number;

  /**
   * @description
   * How many draw calls they take
   */
  readonly batches: number;

  /**
   * @description
   * The commands that are not painted because no texture is held under the name they use, in the order of the list
   */
  readonly skipped: ReadonlyArray<ISkip>;

  /**
   * @description
   * The ids of the TextDraws those commands are of: something of each is not painted
   */
  readonly unpainted: ReadonlySet<string>;
}
