import type { TNullable } from "@eoussama/core";

import type { IBone } from "./bone.type.ts";
import type { IMatrix } from "./matrix.type.ts";



/**
 * @description
 * A frame of a clump: a place relative to a parent frame.
 * Atomics hang on frames, and frames form the tree that makes the parts of a vehicle or the bones of a skin.
 */
export interface IFrame {

  /**
   * @description
   * The frame's name, which is empty for a frame that has none.
   * The game tells the parts of a model apart by it, and compares it with regard to case.
   */
  readonly name: string;

  /**
   * @description
   * Where the frame is, in the space of its parent
   */
  readonly matrix: IMatrix;

  /**
   * @description
   * The place of the frame's parent among the frames, or null for a frame that has none.
   * A parent comes before its children, and the first frame is the clump's own.
   */
  readonly parent: TNullable<number>;

  /**
   * @description
   * The bone number of the frame, by which animations name it, or null for a frame that is no bone
   */
  readonly boneId: TNullable<number>;

  /**
   * @description
   * The bones of the skin, on the one frame that holds their list, and null on every other.
   * The list is the tree of the bones written out in one line.
   */
  readonly bones: TNullable<ReadonlyArray<IBone>>;
}
