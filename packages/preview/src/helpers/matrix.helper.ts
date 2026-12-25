import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";
import type { IMatrix } from "@satd/models";

import type { TAxis } from "../enums/index.ts";
import type { IQuaternion } from "../types/index.ts";

import { IDENTITY_MATRIX } from "../consts/index.ts";
import { EAxis } from "../enums/index.ts";



/**
 * @description
 * How many radians a degree is, as the 32-bit float the engine multiplies an angle by
 */
const RADIANS_PER_DEGREE = Math.fround(Math.PI / 180);

/**
 * @description
 * Turn a direction by a matrix, without moving it: the engine keeps a matrix as rows and multiplies a vector
 * from the left, so the direction comes out as its x times the first row, its y times the second and its z times the third.
 * See "Frames" in docs/models.md.
 *
 * @param vector - The direction, in the space of the thing the matrix places
 * @param matrix - The matrix
 * @returns The direction in the space the matrix places the thing in
 */
export function transformVector(vector: IVector3, matrix: IMatrix): IVector3 {
  const { right, up, at } = matrix;

  return {
    x: vector.x * right.x + vector.y * up.x + vector.z * at.x,
    y: vector.x * right.y + vector.y * up.y + vector.z * at.y,
    z: vector.x * right.z + vector.y * up.z + vector.z * at.z,
  };
}

/**
 * @description
 * Place a point by a matrix: turn it, then move it to where the matrix has its origin
 *
 * @param point - The point, in the space of the thing the matrix places
 * @param matrix - The matrix
 * @returns The point in the space the matrix places the thing in
 */
export function transformPoint(point: IVector3, matrix: IMatrix): IVector3 {
  const turned = transformVector(point, matrix);

  return { x: turned.x + matrix.position.x, y: turned.y + matrix.position.y, z: turned.z + matrix.position.z };
}

/**
 * @description
 * Combine two matrices into the one that does what the first does and then what the second does.
 * The matrix of a frame in the space of its root is its own matrix combined with its parent's, and so on up:
 * the frame's own applies first.
 *
 * @param first - The matrix that applies first
 * @param second - The matrix that applies to what the first gives
 * @returns The matrix that does both, in that order
 */
export function multiplyMatrices(first: IMatrix, second: IMatrix): IMatrix {
  return {
    right: transformVector(first.right, second),
    up: transformVector(first.up, second),
    at: transformVector(first.at, second),
    position: transformPoint(first.position, second),
  };
}

/**
 * @description
 * Give the matrix of a turn about one of the three axes, as the engine's rotation routine builds it:
 * by the right hand rule, counterclockwise for a viewer the axis points at.
 * The engine works the angle out in 32-bit floats, and so does this: the sine and the cosine are rounded to 32 bits,
 * which also keeps them the same on every machine. A sine of 0 is taken from 0, so that no row holds a zero with a sign.
 * See "Rotation" under "Where the model is put" in docs/models.md.
 *
 * @param axis - The axis to turn about
 * @param degrees - The angle of the turn, in degrees
 * @returns The matrix of the turn
 */
export function toRotationMatrix(axis: TAxis, degrees: number): IMatrix {
  const radians = Math.fround(Math.fround(degrees) * RADIANS_PER_DEGREE);
  const sine = Math.fround(Math.sin(radians));
  const cosine = Math.fround(Math.cos(radians));

  switch (axis) {
    case EAxis.X:
      return { ...IDENTITY_MATRIX, up: { x: 0, y: cosine, z: sine }, at: { x: 0, y: 0 - sine, z: cosine } };

    case EAxis.Y:
      return { ...IDENTITY_MATRIX, right: { x: cosine, y: 0, z: 0 - sine }, at: { x: sine, y: 0, z: cosine } };

    case EAxis.Z:
      return { ...IDENTITY_MATRIX, right: { x: cosine, y: sine, z: 0 }, up: { x: 0 - sine, y: cosine, z: 0 } };
  }
}

/**
 * @description
 * Give the matrix that moves a thing and turns nothing
 *
 * @param position - Where the origin of the thing goes
 * @returns The matrix of the move
 */
export function toTranslationMatrix(position: IVector3): IMatrix {
  return { ...IDENTITY_MATRIX, position };
}

/**
 * @description
 * Give the matrix that stretches a thing along its three axes and moves nothing
 *
 * @param scale - How many times longer the thing gets along each axis
 * @returns The matrix of the stretch
 */
export function toScaleMatrix(scale: IVector3): IMatrix {
  return { ...IDENTITY_MATRIX, right: { x: scale.x, y: 0, z: 0 }, up: { x: 0, y: scale.y, z: 0 }, at: { x: 0, y: 0, z: scale.z } };
}

/**
 * @description
 * Give the matrix of a bone in a pose, from the rotation and the position an animation gives it.
 * The three rows are those the engine makes of a quaternion of length 1.
 * See "Bones" in docs/models.md.
 *
 * @param rotation - The rotation of the bone
 * @param position - The position of the bone
 * @returns The matrix of the bone, in the space of the bone above it
 */
export function toQuaternionMatrix(rotation: IQuaternion, position: IVector3): IMatrix {
  const { x, y, z, w } = rotation;

  return {
    right: { x: 1 - 2 * (y * y + z * z), y: 2 * (x * y + w * z), z: 2 * (x * z - w * y) },
    up: { x: 2 * (x * y - w * z), y: 1 - 2 * (x * x + z * z), z: 2 * (y * z + w * x) },
    at: { x: 2 * (x * z + w * y), y: 2 * (y * z - w * x), z: 1 - 2 * (x * x + y * y) },
    position,
  };
}

/**
 * @description
 * Give the matrix that undoes another one: what the one places, the other brings back.
 * A matrix that flattens space, which a skin made by a tool can hold, has none.
 *
 * @param matrix - The matrix to undo
 * @returns The matrix that undoes it, or null if nothing does
 */
export function invertMatrix(matrix: IMatrix): TNullable<IMatrix> {
  const { right, up, at, position } = matrix;
  const cofactors = {
    right: { x: up.y * at.z - up.z * at.y, y: at.y * right.z - at.z * right.y, z: right.y * up.z - right.z * up.y },
    up: { x: up.z * at.x - up.x * at.z, y: at.z * right.x - at.x * right.z, z: right.z * up.x - right.x * up.z },
    at: { x: up.x * at.y - up.y * at.x, y: at.x * right.y - at.y * right.x, z: right.x * up.y - right.y * up.x },
  };
  const determinant = right.x * cofactors.right.x + right.y * cofactors.up.x + right.z * cofactors.at.x;

  if (determinant === 0 || !Number.isFinite(determinant)) {
    return null;
  }

  const turn: IMatrix = {
    right: { x: cofactors.right.x / determinant, y: cofactors.right.y / determinant, z: cofactors.right.z / determinant },
    up: { x: cofactors.up.x / determinant, y: cofactors.up.y / determinant, z: cofactors.up.z / determinant },
    at: { x: cofactors.at.x / determinant, y: cofactors.at.y / determinant, z: cofactors.at.z / determinant },
    position: { x: 0, y: 0, z: 0 },
  };
  const origin = transformVector(position, turn);

  return { ...turn, position: { x: -origin.x, y: -origin.y, z: -origin.z } };
}
