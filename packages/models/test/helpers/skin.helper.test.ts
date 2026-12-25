import type { ISkinInit } from "../builders/skin.builder.ts";

import { describe, expect, it } from "vitest";

import { EModelFileErrorCode } from "../../src/enums/model-file-error-code.enum.ts";
import { ModelFileError } from "../../src/errors/model-file.error.ts";
import { readSkin } from "../../src/helpers/skin.helper.ts";
import { join } from "../builders/bytes.builder.ts";
import { buildChunk, openChunk } from "../builders/chunk.builder.ts";
import { IDENTITY } from "../builders/frame.builder.ts";
import { buildSkin, toBoneMatrix } from "../builders/skin.builder.ts";



/**
 * @description
 * A skin of two bones for three vertices: the first on one bone, the second on the other, the third between the two
 */
const SKIN: ISkinInit = {
  boneIndices: [[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0]],
  weights: [[1, 0, 0, 0], [1, 0, 0, 0], [0.5, 0.5, 0, 0]],
  matrices: [toBoneMatrix(IDENTITY), toBoneMatrix([0, 1, 0, -1, 0, 0, 0, 0, 1, 0.5, -2, 4])],
};

/**
 * @description
 * What the reader gives for the two matrices of the skin
 */
const MATRICES = [
  { right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 0, z: 1 }, position: { x: 0, y: 0, z: 0 } },
  { right: { x: 0, y: 1, z: 0 }, up: { x: -1, y: 0, z: 0 }, at: { x: 0, y: 0, z: 1 }, position: { x: 0.5, y: -2, z: 4 } },
];

/**
 * @description
 * Read a skin built from what is given, for a geometry of as many vertices as it has bone numbers
 *
 * @param init - What the skin is built from
 * @returns What the reader gives for the skin
 */
function read(init: ISkinInit): ReturnType<typeof readSkin> {
  const bytes = buildSkin(init);

  return readSkin(bytes, openChunk(bytes), init.boneIndices.length);
}

describe("readSkin", () => {
  it("should read the bones and the weights of each vertex, and the matrix of each bone", () => {
    const [error, skin] = read(SKIN);

    expect(error).toBeNull();
    expect(skin).toEqual({
      boneCount: 2,
      maxWeights: 4,
      usedBones: new Uint8Array(0),
      boneIndices: Uint8Array.from([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]),
      weights: Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0]),
      inverseMatrices: MATRICES,
    });
  });

  it("should take the first three values of each row of a matrix, and not the fourth", () => {
    const [, skin] = read({ ...SKIN, matrices: [[1, 2, 3, 99, 4, 5, 6, 98, 7, 8, 9, 97, 10, 11, 12, 96], toBoneMatrix(IDENTITY)] });

    expect(skin?.inverseMatrices[0]).toEqual({
      right: { x: 1, y: 2, z: 3 },
      up: { x: 4, y: 5, z: 6 },
      at: { x: 7, y: 8, z: 9 },
      position: { x: 10, y: 11, z: 12 },
    });
  });

  it("should read the list of the bones in use as the skin gives it, and what follows the list after it", () => {
    const [error, skin] = read({ ...SKIN, usedBones: [1, 0, 7] });

    expect(error).toBeNull();
    expect(skin?.usedBones).toEqual(Uint8Array.from([1, 0, 7]));
    expect(skin?.boneIndices).toEqual(Uint8Array.from([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]));
    expect(skin?.inverseMatrices).toEqual(MATRICES);
  });

  it("should give the most weights a skin says a vertex has, whatever it says", () => {
    for (const maxWeights of [1, 2, 3, 4, 200]) {
      const [, skin] = read({ ...SKIN, maxWeights });

      expect(skin?.maxWeights).toBe(maxWeights);
      expect(skin?.inverseMatrices).toEqual(MATRICES);
    }
  });

  it("should read the older layout, which lists no bones in use and has four bytes before each matrix", () => {
    const [error, skin] = read({ ...SKIN, maxWeights: 0 });

    expect(error).toBeNull();
    expect(skin).toEqual({
      boneCount: 2,
      maxWeights: 2,
      usedBones: Uint8Array.from([0, 1]),
      boneIndices: Uint8Array.from([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]),
      weights: Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0]),
      inverseMatrices: MATRICES,
    });
  });

  it("should not take the number of bones in use for a list in the older layout", () => {
    const bytes = buildSkin({ ...SKIN, maxWeights: 0 });

    bytes[13] = 9;

    expect(readSkin(bytes, openChunk(bytes), 3)[1]?.inverseMatrices).toEqual(MATRICES);
    expect(readSkin(bytes, openChunk(bytes), 3)[1]?.usedBones).toEqual(Uint8Array.from([0, 1]));
  });

  it("should work out the most weights of an older skin as the engine does: from 1, counting on at each vertex while the next weight is not 0", () => {
    const cases: ReadonlyArray<readonly [ISkinInit["weights"], number]> = [
      [[[1, 0, 0, 0], [1, 0, 0, 0]], 1],
      [[[1, 0, 0.5, 0.5]], 1],
      [[[0.5, 0.5, 0, 0], [1, 0, 0, 0]], 2],
      [[[0.5, 0.5, 0, 0], [0.2, 0, 0.4, 0.4]], 4],
      [[[0.4, 0.3, 0.3, 0], [1, 0, 0, 0.5]], 4],
      [[[0.25, 0.25, 0.25, 0.25]], 4],
      [[[1, -0, 0, 0]], 2],
      [[], 1],
    ];

    for (const [weights, maxWeights] of cases) {
      expect(read({ ...SKIN, maxWeights: 0, weights, boneIndices: weights.map(() => [0, 1, 0, 1] as const) })[1]?.maxWeights).toBe(maxWeights);
    }
  });

  it("should list the bones an older skin uses as the engine does: each one a vertex names with a weight, among the weights the skin blends", () => {
    const [, skin] = read({
      ...SKIN,
      maxWeights: 0,
      boneIndices: [[5, 9, 9, 9], [3, 5, 8, 8], [1, 3, 5, 2]],
      weights: [[1, 0, 0, 0], [0.5, 0.5, 0, 0], [0, 0.5, 0.5, 0]],
    });

    expect(skin?.maxWeights).toBe(3);
    expect(skin?.usedBones).toEqual(Uint8Array.from([5, 3]));
  });

  it("should keep the weights as the file holds them, whether they add up to 1 or not", () => {
    const [, skin] = read({ ...SKIN, weights: [[0.5, 0.25, 0, 0], [2, 2, 2, 2], [0, 0, 0, 0]] });

    expect(skin?.weights).toEqual(Float32Array.from([0.5, 0.25, 0, 0, 2, 2, 2, 2, 0, 0, 0, 0]));
  });

  it("should keep a bone number the skin has no bone for, as the game does", () => {
    const [error, skin] = read({ ...SKIN, boneIndices: [[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 255]] });

    expect(error).toBeNull();
    expect(skin?.boneIndices[11]).toBe(255);
  });

  it("should read a skin of no bones, and one for no vertices", () => {
    expect(read({ boneIndices: [[0, 0, 0, 0]], weights: [[1, 0, 0, 0]], matrices: [] })[1]).toEqual({
      boneCount: 0,
      maxWeights: 4,
      usedBones: new Uint8Array(0),
      boneIndices: Uint8Array.from([0, 0, 0, 0]),
      weights: Float32Array.from([1, 0, 0, 0]),
      inverseMatrices: [],
    });
    expect(read({ boneIndices: [], weights: [], matrices: [toBoneMatrix(IDENTITY)] })[1]).toEqual({
      boneCount: 1,
      maxWeights: 4,
      usedBones: new Uint8Array(0),
      boneIndices: new Uint8Array(0),
      weights: new Float32Array(0),
      inverseMatrices: [MATRICES[0]],
    });
  });

  it("should not look at the split that ends a skin, whatever it holds or lacks", () => {
    expect(read({ ...SKIN, split: [] })[1]?.inverseMatrices).toEqual(MATRICES);
    expect(read({ ...SKIN, split: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] })[1]?.inverseMatrices).toEqual(MATRICES);
  });

  it("should read floats that do not start on a boundary of 4 bytes", () => {
    const bytes = join([9, 9, 9], buildSkin({ ...SKIN, usedBones: [0] })).subarray(3);

    expect(readSkin(bytes, openChunk(bytes), 3)[1]?.weights).toEqual(Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0]));
  });

  it("should give arrays of their own, which do not show the bytes they were read from", () => {
    const bytes = buildSkin(SKIN);
    const [, skin] = readSkin(bytes, openChunk(bytes), 3);

    bytes.fill(0);

    expect(skin?.boneIndices).toEqual(Uint8Array.from([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]));
    expect(skin?.weights[8]).toBe(0.5);
  });

  it("should return an error for a skin too short to say how many bones it has", () => {
    const bytes = buildChunk(0x116, [2, 0, 4]);
    const [error, skin] = readSkin(bytes, openChunk(bytes), 3);

    expect(error).toBeInstanceOf(ModelFileError);
    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.message).toBe("The start of a skin takes 4 bytes, and 3 are there, at byte 12");
    expect(skin).toBeNull();
  });

  it("should return an error when the skin is shorter than its bones and its vertices take", () => {
    const bytes = buildSkin({ ...SKIN, split: [] });
    const [error, skin] = readSkin(bytes.subarray(0, bytes.length - 1), { ...openChunk(bytes), end: bytes.length - 1 }, 3);

    expect(error?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(error?.message).toBe("A skin of 2 bones for 3 vertices takes 192 bytes, and 191 are there, at byte 12");
    expect(skin).toBeNull();
  });

  it("should count the list of the bones in use, and the bytes before each matrix of the older layout", () => {
    const listed = buildSkin({ ...SKIN, usedBones: [0, 1], split: [] });
    const old = buildSkin({ ...SKIN, maxWeights: 0 });

    expect(readSkin(listed, { ...openChunk(listed), end: listed.length - 1 }, 3)[0]?.reason).toBe("A skin of 2 bones for 3 vertices takes 194 bytes, and 193 are there");
    expect(readSkin(old, { ...openChunk(old), end: old.length - 1 }, 3)[0]?.reason).toBe("A skin of 2 bones for 3 vertices takes 200 bytes, and 199 are there");
  });

  it("should return an error when the geometry has more vertices than the skin holds", () => {
    const bytes = buildSkin(SKIN);

    expect(readSkin(bytes, openChunk(bytes), 4)[0]?.code).toBe(EModelFileErrorCode.TRUNCATED);
    expect(readSkin(bytes, openChunk(bytes), 65535)[0]?.reason).toBe("A skin of 2 bones for 65535 vertices takes 1310832 bytes, and 204 are there");
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = buildSkin(SKIN);
    const copy = bytes.slice();

    readSkin(bytes, openChunk(bytes), 3);

    expect(bytes).toEqual(copy);
  });
});
