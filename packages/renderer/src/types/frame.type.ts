import type { ITexture } from "./texture.type.ts";



/**
 * @description
 * One draw call: consecutive quads the graphics card draws in one go
 */
export interface IBatch {

  /**
   * @description
   * The first quad it draws
   */
  first: number;

  /**
   * @description
   * How many quads it draws
   */
  count: number;

  /**
   * @description
   * The textures its quads read from, at most eight. Each is bound to the texture unit of its place in the list.
   */
  readonly textures: Array<ITexture>;
}

/**
 * @description
 * The buffers a display list is written into before the graphics card draws it.
 * They are made once and written over each time a screen is painted, so painting a list of the same length again
 * makes no buffer. One that is too small is replaced by a larger one.
 */
export interface IFrame {

  /**
   * @description
   * How many quads the buffers have room for
   */
  capacity: number;

  /**
   * @description
   * The quads, 72 bytes each, as the graphics card takes them
   */
  data: ArrayBuffer;

  /**
   * @description
   * The same bytes, to write the numbers of a quad
   */
  floats: Float32Array<ArrayBuffer>;

  /**
   * @description
   * The same bytes, to write the color of a quad and how it is painted
   */
  bytes: Uint8Array<ArrayBuffer>;

  /**
   * @description
   * The draw calls, which are kept from one frame to the next and written over like the quads.
   * A frame uses as many of them as it needs, from the first, and the list holds the most any frame needed.
   */
  readonly batches: Array<IBatch>;
}

/**
 * @description
 * How far the buffers of a frame are written
 */
export interface IFrameWriter {

  /**
   * @description
   * The buffers
   */
  readonly frame: IFrame;

  /**
   * @description
   * How many quads were written
   */
  quads: number;

  /**
   * @description
   * How many draw calls were closed
   */
  batches: number;

  /**
   * @description
   * The draw call that is being gathered
   */
  batch: IBatch;

  /**
   * @description
   * The left edge of the pixels the quads cover that were written since somebody last asked, which is Infinity when they cover none
   */
  left: number;

  /**
   * @description
   * Their top edge
   */
  top: number;

  /**
   * @description
   * Their right edge, which is -Infinity when they cover none
   */
  right: number;

  /**
   * @description
   * Their bottom edge
   */
  bottom: number;
}
