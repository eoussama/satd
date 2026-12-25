import type { TResult } from "@eoussama/core";
import type { IChunk } from "@satd/assets";

import type { ModelFileError } from "../errors/index.ts";
import type { IMatrix, ISkin } from "../types/index.ts";

import { readFloats, readVector } from "./bytes.helper.ts";
import { checkChunkSize } from "./chunk.helper.ts";



/**
 * @description
 * How long what a skin starts with is, in bytes: the number of its bones, how many of them a vertex uses,
 * the most weights a vertex has, and a byte that is not used
 */
const SKIN_HEADER_SIZE = 4;

/**
 * @description
 * How many bones move a vertex, and so how many bone numbers and weights a vertex has
 */
const BONES_PER_VERTEX = 4;

/**
 * @description
 * How long the matrix of a bone is, in bytes: four rows of three floats, each followed by a fourth value
 * that is not part of the matrix
 */
const MATRIX_SIZE = 64;

/**
 * @description
 * How long a row of the matrix of a bone is, in bytes, its fourth value included
 */
const MATRIX_ROW_SIZE = 16;

/**
 * @description
 * How many bytes come before the matrix of each bone in the older layout of a skin, and are skipped
 */
const OLD_MATRIX_PREFIX_SIZE = 4;

/**
 * @description
 * Work out the most weights a vertex of a skin in the older layout has, the way the engine does:
 * it starts from 1, and at each vertex counts on from where it stands for as long as the next weight is not 0.
 * A weight is not 0 when any of its bits is set.
 *
 * @param view - The bytes of the file
 * @param weights - Where the weights of the first vertex start
 * @param vertexCount - How many vertices the skin is for
 * @returns The number, from 1 to 4
 */
function findMaxWeights(view: DataView, weights: number, vertexCount: number): number {
  let maxWeights = 1;

  for (let vertex = 0; vertex < vertexCount; vertex++) {
    while (maxWeights < BONES_PER_VERTEX && view.getUint32(weights + (vertex * BONES_PER_VERTEX + maxWeights) * 4, true) !== 0) {
      maxWeights++;
    }
  }

  return maxWeights;
}

/**
 * @description
 * List the bones the vertices of a skin in the older layout use, the way the engine does:
 * each bone a vertex names with a weight that is not 0, among as many weights as the skin blends,
 * in the order the vertices come to them
 *
 * @param view - The bytes of the file
 * @param indices - Where the bone numbers of the first vertex start
 * @param vertexCount - How many vertices the skin is for
 * @param maxWeights - The most weights of a vertex the skin blends
 * @returns The numbers of the bones, each once
 */
function findUsedBones(view: DataView, indices: number, vertexCount: number, maxWeights: number): Uint8Array {
  const weights = indices + vertexCount * BONES_PER_VERTEX;
  const bones = new Set<number>();

  for (let vertex = 0; vertex < vertexCount; vertex++) {
    for (let place = vertex * BONES_PER_VERTEX; place < vertex * BONES_PER_VERTEX + maxWeights; place++) {
      if (view.getUint32(weights + place * 4, true) !== 0) {
        bones.add(view.getUint8(indices + place));
      }
    }
  }

  return Uint8Array.from(bones);
}

/**
 * @description
 * Read the matrix of a bone: the first three values of each of its four rows
 *
 * @param view - The bytes of the file
 * @param offset - Where the matrix starts
 * @returns The matrix that takes a vertex of the model into the space of the bone
 */
function readBoneMatrix(view: DataView, offset: number): IMatrix {
  return {
    right: readVector(view, offset),
    up: readVector(view, offset + MATRIX_ROW_SIZE),
    at: readVector(view, offset + 2 * MATRIX_ROW_SIZE),
    position: readVector(view, offset + 3 * MATRIX_ROW_SIZE),
  };
}

/**
 * @description
 * Read the skin of a geometry from the addition that holds it: for each vertex the numbers of four bones
 * and a weight for each, then a matrix for each bone.
 * A skin that says a vertex has no weights at most is in an older layout, which has no list of the bones in use
 * and four bytes to skip before each matrix. For such a skin the engine works out the most weights of a vertex
 * and the bones in use from the vertices, and so does this.
 * The split that ends a skin is stepped over: a preview has no use for it.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds the skin
 * @param vertexCount - How many vertices the geometry of the skin has
 * @returns The skin, or an error if the addition is too short to hold it
 */
export function readSkin(bytes: Uint8Array, chunk: IChunk, vertexCount: number): TResult<ModelFileError, ISkin> {
  const headerError = checkChunkSize(chunk, SKIN_HEADER_SIZE, "The start of a skin");

  if (headerError !== null) {
    return [headerError, null];
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const boneCount = view.getUint8(chunk.start);
  const declaredWeights = view.getUint8(chunk.start + 2);
  const isOld = declaredWeights === 0;
  const listed = chunk.start + SKIN_HEADER_SIZE;
  const indices = listed + (isOld ? 0 : view.getUint8(chunk.start + 1));
  const weights = indices + vertexCount * BONES_PER_VERTEX;
  const prefix = isOld ? OLD_MATRIX_PREFIX_SIZE : 0;
  const matrices = weights + vertexCount * BONES_PER_VERTEX * 4;
  const sizeError = checkChunkSize(chunk, matrices + boneCount * (prefix + MATRIX_SIZE) - chunk.start, `A skin of ${boneCount} bones for ${vertexCount} vertices`);

  if (sizeError !== null) {
    return [sizeError, null];
  }

  const maxWeights = isOld ? findMaxWeights(view, weights, vertexCount) : declaredWeights;

  return [null, {
    boneCount,
    maxWeights,
    usedBones: isOld ? findUsedBones(view, indices, vertexCount, maxWeights) : bytes.slice(listed, indices),
    boneIndices: bytes.slice(indices, weights),
    weights: readFloats(view, weights, vertexCount * BONES_PER_VERTEX),
    inverseMatrices: Array.from({ length: boneCount }, (_, bone) => readBoneMatrix(view, matrices + prefix + bone * (prefix + MATRIX_SIZE))),
  }];
}
