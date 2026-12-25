import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";

import type { IQuaternion } from "./quaternion.type.ts";



/**
 * @description
 * Where an animation has a bone at one instant
 */
export interface IBonePose {

  /**
   * @description
   * The rotation of the bone, as the game blends it between two keys. It is not brought to a length of 1.
   */
  readonly rotation: IQuaternion;

  /**
   * @description
   * The position of the bone, or null when the keys of its track hold rotations alone
   */
  readonly position: TNullable<IVector3>;
}

/**
 * @description
 * The vertices of a skin in a pose
 */
export interface IPosedSkin {

  /**
   * @description
   * The place of each vertex in the space of the root of the clump, three floats each
   */
  readonly positions: Float32Array;

  /**
   * @description
   * The normal of each vertex in that space, three floats each, or null for a geometry without normals
   */
  readonly normals: TNullable<Float32Array>;
}
