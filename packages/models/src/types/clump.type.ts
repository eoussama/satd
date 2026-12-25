import type { TNullable } from "@eoussama/core";

import type { IAtomic } from "./atomic.type.ts";
import type { IFrame } from "./frame.type.ts";
import type { IGeometry } from "./geometry.type.ts";



/**
 * @description
 * A clump, which is a whole model as its file holds it: frames, geometries, and the atomics that bind the two.
 * It is what the file says and no more. Which of its parts the game shows, and where, is for the game's own rules.
 */
export interface IClump {

  /**
   * @description
   * The frames, in the order of the file. The first is the clump's own.
   */
  readonly frames: ReadonlyArray<IFrame>;

  /**
   * @description
   * The geometries, in the order of the file
   */
  readonly geometries: ReadonlyArray<IGeometry>;

  /**
   * @description
   * The atomics, in the order of the file.
   * The engine keeps the atomics of a clump it has just read in the reverse of this order.
   */
  readonly atomics: ReadonlyArray<IAtomic>;

  /**
   * @description
   * The collision model the game keeps in the file of a vehicle, as its bytes, or null for a clump without one.
   * It is laid out like one model of a collision file.
   */
  readonly collision: TNullable<Uint8Array>;

  /**
   * @description
   * The collision model SA-MP keeps in the file of a custom object, as its bytes, or null for a clump without one.
   * The game itself does not know the chunk.
   */
  readonly customCollision: TNullable<Uint8Array>;
}
