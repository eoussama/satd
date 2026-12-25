import type { IBone, IClump, IGeometry, IMatrix, ISkin } from "@satd/models";

import type { IAnimationKey, IAnimationTrack } from "../../src/types/source.type.ts";

import { EBoneFlag } from "@satd/models";

import { buildAtomic, buildClump, buildFrame, buildGeometry } from "./clump.builder.ts";
import { moveTo } from "./matrix.builder.ts";



/**
 * @description
 * The bones and the weights of one vertex of a skin built for a test: up to four bones, each with its weight
 */
export type TInfluences = ReadonlyArray<readonly [number, number]>;

/**
 * @description
 * Build a skin
 *
 * @param inverseMatrices - For each bone, the matrix that takes a vertex into the space of that bone
 * @param influences - The bones and the weights of each vertex
 * @param values - What differs from a skin that blends four weights
 * @returns The skin
 */
export function buildSkinData(inverseMatrices: ReadonlyArray<IMatrix>, influences: ReadonlyArray<TInfluences>, values: Partial<ISkin> = {}): ISkin {
  return {
    boneCount: inverseMatrices.length,
    maxWeights: 4,
    usedBones: new Uint8Array(inverseMatrices.map((_, index) => index)),
    boneIndices: new Uint8Array(influences.flatMap(vertex => [0, 1, 2, 3].map(slot => vertex[slot]?.[0] ?? 0))),
    weights: new Float32Array(influences.flatMap(vertex => [0, 1, 2, 3].map(slot => vertex[slot]?.[1] ?? 0))),
    inverseMatrices,
    ...values,
  };
}

/**
 * @description
 * Build the list of the bones of a skin from the flags of each, numbered from 0 in the order of the list
 *
 * @param flags - The flags of each bone
 * @returns The list
 */
export function buildBones(flags: ReadonlyArray<number>): ReadonlyArray<IBone> {
  return flags.map((flag, index) => ({ id: index, index, flags: flag }));
}

/**
 * @description
 * Build a track of an animation
 *
 * @param boneId - The number of the bone it moves
 * @param keys - Its keys
 * @returns The track
 */
export function buildTrack(boneId: number, keys: ReadonlyArray<IAnimationKey>): IAnimationTrack {
  return { boneId, keys };
}

/**
 * @description
 * Build a track that holds its bone in one rotation at all times
 *
 * @param boneId - The number of the bone
 * @param rotation - The rotation, as x, y, z and w
 * @param position - The position of the bone, if the track holds one
 * @returns The track
 */
export function buildHold(boneId: number, rotation: readonly [number, number, number, number], position: IAnimationKey["position"] = null): IAnimationTrack {
  const [x, y, z, w] = rotation;

  return buildTrack(boneId, [{ time: 0, rotation: { x, y, z, w }, position }]);
}

/**
 * @description
 * Build the geometry of a skin of two bones, one above the other: the first at the origin, the second a unit up.
 * It has three vertices on the z axis: half a unit up and moved by the first bone, a unit and a half up and moved
 * by the second, and one at the joint, a unit up, that both move by half.
 *
 * @param values - What differs from a skin that blends four weights
 * @returns The geometry
 */
export function buildLimb(values: Partial<ISkin> = {}): IGeometry {
  return buildGeometry({
    positions: [[0, 0, 0.5], [0, 0, 1.5], [0, 0, 1]],
    normals: [[1, 0, 0], [0, 0, 1], [0, 1, 0]],
    triangles: [[0, 1, 2]],
    skin: buildSkinData([moveTo(0, 0, 0), moveTo(0, 0, -1)], [[[0, 1]], [[1, 1]], [[0, 0.5], [1, 0.5]]], values),
  });
}

/**
 * @description
 * Build the clump of a skin: a root, and below it the frame that holds the list of the bones.
 * The frames of the bones hold matrices that are not those of the pose, as the frames of a custom skin do.
 *
 * @param geometry - The geometry of the skin
 * @param flags - The flags of each bone of the list
 * @returns The clump
 */
export function buildSkinClump(geometry: IGeometry, flags: ReadonlyArray<number> = [0, EBoneFlag.NO_CHILDREN]): IClump {
  const bones = buildBones(flags);

  return buildClump(
    [buildFrame("walker", null, moveTo(7, 7, 7)), ...bones.map((bone, index) => buildFrame(`bone${index}`, index === 0 ? 0 : index, moveTo(3, 3, 3), bone.id, index === 0 ? bones : null))],
    [geometry],
    [buildAtomic(0, 0)],
  );
}
