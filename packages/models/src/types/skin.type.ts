import type { IMatrix } from "./matrix.type.ts";



/**
 * @description
 * The skin of a geometry: which bones move each vertex, and by how much.
 * A bone is named by its place in the list of bones that one of the frames of the clump holds.
 */
export interface ISkin {

  /**
   * @description
   * How many bones the skin has
   */
  readonly boneCount: number;

  /**
   * @description
   * For each vertex, the numbers of four bones, one byte each
   */
  readonly boneIndices: Uint8Array;

  /**
   * @description
   * For each vertex, four weights, one for each of its four bones.
   * They are as the file holds them: the game scales the four of a vertex so that they add up to 1
   * when it takes a skinned model in.
   */
  readonly weights: Float32Array;

  /**
   * @description
   * For each bone, the matrix that takes a vertex of the model into the space of that bone
   */
  readonly inverseMatrices: ReadonlyArray<IMatrix>;
}
