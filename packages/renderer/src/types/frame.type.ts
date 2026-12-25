import type { ITexture } from "./texture.type.ts";



/**
 * @description
 * The buffers a display list is written into before the graphics card draws it.
 * They are made once and written over each time a screen is painted, so painting a list of the same length again
 * makes nothing new. One that is too small is replaced by a larger one.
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
   * One byte for each command of the list, which says what the game sets right before it paints the command
   */
  marks: Uint8Array<ArrayBuffer>;

  /**
   * @description
   * The draw calls, three numbers each: the first quad it draws, how many it draws, and how many textures it reads from
   */
  batches: Int32Array<ArrayBuffer>;

  /**
   * @description
   * The textures each draw call reads from, eight places for each: the texture at a place is bound to the unit
   * of that number. The places a draw call does not use hold what an earlier frame left there.
   */
  textures: Array<ITexture>;
}
