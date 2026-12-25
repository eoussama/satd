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
   * The most weights of a vertex the engine blends. It chooses by this number how it moves the vertices:
   * by the first bone of each alone for 1, by the first two for 2, and by all four above that.
   * A skin says it. For one in the older layout, which does not, it is worked out from the weights as the engine does.
   */
  readonly maxWeights: number;

  /**
   * @description
   * The numbers of the bones the vertices use, one byte each, as the skin lists them.
   * For a skin in the older layout, which has no list, it is worked out from the vertices as the engine does.
   * When the skin blends one weight and the list has one bone, the engine moves every vertex by that bone,
   * whatever the vertex names. It also goes by the list to hand a graphics card the matrices of these bones alone,
   * when the skin has more bones than the card takes.
   */
  readonly usedBones: Uint8Array;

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
