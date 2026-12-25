import type { IVector3 } from "@satd/model";
import type { IMatrix } from "@satd/models";



/**
 * @description
 * Write a vector as a list of its three numbers, each rounded to six decimals, so that it can be compared
 * with numbers worked out by hand
 *
 * @param vector - The vector
 * @returns Its x, y and z
 */
export function toList(vector: IVector3): ReadonlyArray<number> {
  return [vector.x, vector.y, vector.z].map(value => Math.round(value * 1e6) / 1e6 + 0);
}

/**
 * @description
 * Write a matrix as its four rows, each a list of three numbers rounded to six decimals
 *
 * @param matrix - The matrix
 * @returns Its right, up, at and position rows
 */
export function toRows(matrix: IMatrix): ReadonlyArray<ReadonlyArray<number>> {
  return [toList(matrix.right), toList(matrix.up), toList(matrix.at), toList(matrix.position)];
}

/**
 * @description
 * Build a matrix that moves a thing to a place and turns nothing
 *
 * @param x - Where the origin goes along x
 * @param y - Where it goes along y
 * @param z - Where it goes along z
 * @returns The matrix
 */
export function moveTo(x: number, y: number, z: number): IMatrix {
  return { right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 0, z: 1 }, position: { x, y, z } };
}
