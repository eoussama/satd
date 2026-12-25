import type { IMatrix } from "@satd/models";



/**
 * @description
 * The matrix that moves nothing and turns nothing: a thing placed by it stands as its own vertices have it
 */
export const IDENTITY_MATRIX: IMatrix = {
  right: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
  at: { x: 0, y: 0, z: 1 },
  position: { x: 0, y: 0, z: 0 },
};
