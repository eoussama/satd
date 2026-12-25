import type { TNullable } from "@eoussama/core";



/**
 * @description
 * An atomic of a clump: it binds a geometry to a frame, and is the thing that is drawn
 */
export interface IAtomic {

  /**
   * @description
   * The place of the atomic's frame among the frames of the clump
   */
  readonly frame: number;

  /**
   * @description
   * The place of the atomic's geometry among the geometries of the clump
   */
  readonly geometry: number;

  /**
   * @description
   * The flags of the atomic, as a set of the bits of EAtomicFlag.
   * RenderWare draws a clump by drawing each of its atomics that has the one for rendering.
   */
  readonly flags: number;

  /**
   * @description
   * Which of the game's own ways of drawing the atomic asks for, as one of the values of EAtomicPipeline,
   * or null for an atomic that asks for none
   */
  readonly pipeline: TNullable<number>;
}
