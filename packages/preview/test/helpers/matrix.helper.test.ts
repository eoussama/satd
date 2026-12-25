import type { IMatrix } from "@satd/models";

import { describe, expect, it } from "vitest";

import { IDENTITY_MATRIX } from "../../src/consts/matrix.const.ts";
import { EAxis } from "../../src/enums/axis.enum.ts";
import { invertMatrix, multiplyMatrices, toQuaternionMatrix, toRotationMatrix, toScaleMatrix, toTranslationMatrix, transformPoint, transformVector } from "../../src/helpers/matrix.helper.ts";
import { moveTo, toList, toRows } from "../builders/matrix.builder.ts";



/**
 * @description
 * A matrix that turns a quarter about z, stretches nothing and moves to (1, 2, 3)
 */
const QUARTER: IMatrix = {
  right: { x: 0, y: 1, z: 0 },
  up: { x: -1, y: 0, z: 0 },
  at: { x: 0, y: 0, z: 1 },
  position: { x: 1, y: 2, z: 3 },
};

describe("transformVector", () => {
  it("should give x times the first row, y times the second and z times the third", () => {
    expect(transformVector({ x: 2, y: 3, z: 4 }, QUARTER)).toEqual({ x: -3, y: 2, z: 4 });
  });

  it("should not move the direction to the origin of the matrix", () => {
    expect(transformVector({ x: 0, y: 0, z: 0 }, QUARTER)).toEqual({ x: 0, y: 0, z: 0 });
  });
});

describe("transformPoint", () => {
  it("should turn the point and then move it to the origin of the matrix", () => {
    expect(transformPoint({ x: 2, y: 3, z: 4 }, QUARTER)).toEqual({ x: -2, y: 4, z: 7 });
  });

  it("should leave a point where it is under the identity", () => {
    expect(transformPoint({ x: 2, y: 3, z: 4 }, IDENTITY_MATRIX)).toEqual({ x: 2, y: 3, z: 4 });
  });
});

describe("multiplyMatrices", () => {
  it("should apply the first matrix before the second", () => {
    const both = multiplyMatrices(moveTo(1, 0, 0), QUARTER);

    // The point (0, 0, 0) is moved to (1, 0, 0), which the quarter turn takes to (0, 1, 0) and then moves by (1, 2, 3).
    expect(transformPoint({ x: 0, y: 0, z: 0 }, both)).toEqual({ x: 1, y: 3, z: 3 });
    expect(transformPoint({ x: 0, y: 0, z: 0 }, multiplyMatrices(QUARTER, moveTo(1, 0, 0)))).toEqual({ x: 2, y: 2, z: 3 });
  });

  it("should give the same matrix when either side is the identity", () => {
    expect(multiplyMatrices(QUARTER, IDENTITY_MATRIX)).toEqual(QUARTER);
    expect(multiplyMatrices(IDENTITY_MATRIX, QUARTER)).toEqual(QUARTER);
  });
});

describe("toRotationMatrix", () => {
  it("should turn y toward z about x, by the right hand rule", () => {
    expect(toRows(toRotationMatrix(EAxis.X, 90))).toEqual([[1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]]);
  });

  it("should turn z toward x about y", () => {
    expect(toRows(toRotationMatrix(EAxis.Y, 90))).toEqual([[0, 0, -1], [0, 1, 0], [1, 0, 0], [0, 0, 0]]);
  });

  it("should turn x toward y about z", () => {
    expect(toRows(toRotationMatrix(EAxis.Z, 90))).toEqual([[0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, 0]]);
  });

  it("should turn the other way for a negative angle", () => {
    expect(toList(transformVector({ x: 1, y: 0, z: 0 }, toRotationMatrix(EAxis.Z, -90)))).toEqual([0, -1, 0]);
  });

  it("should hold the sine and the cosine as 32-bit floats, as the engine does", () => {
    const matrix = toRotationMatrix(EAxis.Z, 30);

    expect(matrix.right.x).toBe(Math.fround(matrix.right.x));
    expect(matrix.right.y).toBe(Math.fround(matrix.right.y));
    expect(matrix.right.y).toBeCloseTo(0.5, 6);
    expect(matrix.right.x).toBeCloseTo(Math.sqrt(3) / 2, 6);
  });

  it("should turn nothing for an angle of 0", () => {
    expect(toRotationMatrix(EAxis.X, 0)).toEqual(IDENTITY_MATRIX);
    expect(toRotationMatrix(EAxis.Y, 0)).toEqual(IDENTITY_MATRIX);
    expect(toRotationMatrix(EAxis.Z, 0)).toEqual(IDENTITY_MATRIX);
  });
});

describe("toTranslationMatrix", () => {
  it("should move a point and turn nothing", () => {
    expect(transformPoint({ x: 1, y: 1, z: 1 }, toTranslationMatrix({ x: 0, y: -4.6, z: 50 }))).toEqual({ x: 1, y: -3.5999999999999996, z: 51 });
    expect(transformVector({ x: 1, y: 1, z: 1 }, toTranslationMatrix({ x: 0, y: -4.6, z: 50 }))).toEqual({ x: 1, y: 1, z: 1 });
  });
});

describe("toScaleMatrix", () => {
  it("should stretch a point along each axis by its own number", () => {
    expect(transformPoint({ x: 1, y: 1, z: 1 }, toScaleMatrix({ x: 1.1, y: 1, z: 2 }))).toEqual({ x: 1.1, y: 1, z: 2 });
  });
});

describe("toQuaternionMatrix", () => {
  it("should turn nothing for the quaternion of no turn, and put the position in the fourth row", () => {
    expect(toQuaternionMatrix({ x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 2, z: 3 })).toEqual(moveTo(1, 2, 3));
  });

  it("should give the rows of a quarter turn about z", () => {
    const half = Math.SQRT1_2;

    expect(toRows(toQuaternionMatrix({ x: 0, y: 0, z: half, w: half }, { x: 0, y: 0, z: 0 }))).toEqual(toRows(toRotationMatrix(EAxis.Z, 90)));
  });

  it("should give the rows of a quarter turn about x and about y", () => {
    const half = Math.SQRT1_2;

    expect(toRows(toQuaternionMatrix({ x: half, y: 0, z: 0, w: half }, { x: 0, y: 0, z: 0 }))).toEqual(toRows(toRotationMatrix(EAxis.X, 90)));
    expect(toRows(toQuaternionMatrix({ x: 0, y: half, z: 0, w: half }, { x: 0, y: 0, z: 0 }))).toEqual(toRows(toRotationMatrix(EAxis.Y, 90)));
  });
});

describe("invertMatrix", () => {
  it("should give the matrix that brings back what the other one places", () => {
    const inverse = invertMatrix(QUARTER);

    expect(inverse).not.toBeNull();
    expect(toList(transformPoint({ x: -2, y: 4, z: 7 }, inverse ?? IDENTITY_MATRIX))).toEqual([2, 3, 4]);
  });

  it("should undo a stretch and a turn together", () => {
    const matrix = multiplyMatrices(toScaleMatrix({ x: 2, y: 4, z: 0.5 }), multiplyMatrices(toRotationMatrix(EAxis.Y, 37), moveTo(5, -6, 7)));
    const inverse = invertMatrix(matrix) ?? IDENTITY_MATRIX;

    expect(toRows(multiplyMatrices(matrix, inverse)).map(row => row.map(value => Math.round(value * 1e5) / 1e5 + 0))).toEqual(toRows(IDENTITY_MATRIX));
  });

  it("should give nothing for a matrix that flattens space", () => {
    expect(invertMatrix({ ...IDENTITY_MATRIX, at: { x: 0, y: 0, z: 0 } })).toBeNull();
  });

  it("should give nothing for a matrix that holds what is not a number", () => {
    expect(invertMatrix({ ...IDENTITY_MATRIX, at: { x: 0, y: 0, z: Number.NaN } })).toBeNull();
  });
});
