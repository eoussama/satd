import { join, toBytes, toFloats } from "./bytes.builder.ts";
import { buildChunk } from "./chunk.builder.ts";



/**
 * @description
 * What a test skin is built from. Whatever is left out is what the skins of the game have:
 * as many bones as there are matrices, no bone in use listed, four weights a vertex at most,
 * and a split of three zeros.
 */
export interface ISkinInit {

  /**
   * @description
   * For each vertex, the numbers of its four bones
   */
  readonly boneIndices: ReadonlyArray<readonly [number, number, number, number]>;

  /**
   * @description
   * For each vertex, its four weights
   */
  readonly weights: ReadonlyArray<readonly [number, number, number, number]>;

  /**
   * @description
   * For each bone, the 16 floats of its matrix: four rows of three values, each followed by a fourth
   */
  readonly matrices: ReadonlyArray<ReadonlyArray<number>>;

  /**
   * @description
   * How many bones the skin says it has
   */
  readonly boneCount?: number;

  /**
   * @description
   * The numbers of the bones in use, which the skin lists after its first four bytes
   */
  readonly usedBones?: ReadonlyArray<number>;

  /**
   * @description
   * The most weights the skin says a vertex has, where 0 marks the older layout
   */
  readonly maxWeights?: number;

  /**
   * @description
   * What follows the matrices
   */
  readonly split?: ArrayLike<number>;
}

/**
 * @description
 * Write the matrix of a bone as the 16 floats a skin keeps: each of the four rows followed by a fourth value,
 * which is a leftover here as it is in the game's files
 *
 * @param rows - The twelve floats of the matrix: right, up, at and position, three each
 * @returns The 16 floats
 */
export function toBoneMatrix(rows: ReadonlyArray<number>): Array<number> {
  return [0, 1, 2, 3].flatMap(row => [...rows.slice(row * 3, row * 3 + 3), 7.5]);
}

/**
 * @description
 * Build the addition that holds the skin of a geometry, in the layout the game's files have
 * or in the older one when the skin says a vertex has no weights at most
 *
 * @param init - What the skin is built from
 * @returns The bytes of the addition
 */
export function buildSkin(init: ISkinInit): Uint8Array<ArrayBuffer> {
  const maxWeights = init.maxWeights ?? 4;
  const usedBones = init.usedBones ?? [];

  return buildChunk(0x116, join(
    [init.boneCount ?? init.matrices.length, usedBones.length, maxWeights, 0],
    maxWeights === 0 ? [] : usedBones,
    init.boneIndices.flat(),
    toFloats(...init.weights.flat()),
    ...init.matrices.map(matrix => join(maxWeights === 0 ? toBytes(0xDEADBEEF, 4) : [], toFloats(...matrix))),
    init.split ?? (maxWeights === 0 ? [] : new Uint8Array(12)),
  ));
}
