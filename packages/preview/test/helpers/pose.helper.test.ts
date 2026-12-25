import type { IAnimationKey } from "../../src/types/source.type.ts";

import { EBoneFlag } from "@satd/models";
import { describe, expect, it } from "vitest";

import { poseSkin, sampleTrack } from "../../src/helpers/pose.helper.ts";
import { buildClump, buildFrame, buildGeometry, buildSquare } from "../builders/clump.builder.ts";
import { moveTo } from "../builders/matrix.builder.ts";
import { buildBones, buildHold, buildLimb, buildSkinClump, buildSkinData, buildTrack } from "../builders/skin.builder.ts";



const HALF = Math.SQRT1_2;

/**
 * @description
 * The rotation that turns nothing
 */
const STILL = { x: 0, y: 0, z: 0, w: 1 };

/**
 * @description
 * A quarter turn about z
 */
const QUARTER_Z = { x: 0, y: 0, z: HALF, w: HALF };

/**
 * @description
 * Build a key
 *
 * @param time - Its moment, in seconds
 * @param rotation - The rotation of the bone
 * @param x - Where the bone is along x, if the key holds a position
 * @returns The key
 */
function key(time: number, rotation: IAnimationKey["rotation"], x?: number): IAnimationKey {
  return { time, rotation, position: x === undefined ? null : { x, y: 0, z: 0 } };
}

/**
 * @description
 * Round the values of a list to five decimals
 *
 * @param values - The values
 * @returns The rounded values
 */
function round(values: ArrayLike<number>): ReadonlyArray<number> {
  return Array.from(values, value => Math.round(value * 1e5) / 1e5 + 0);
}

describe("sampleTrack", () => {
  it("should give no rotation and no position for a track with no key", () => {
    expect(sampleTrack(buildTrack(0, []))).toEqual({ rotation: STILL, position: null });
  });

  it("should stay on the one key of a track", () => {
    expect(sampleTrack(buildTrack(0, [key(0.5, QUARTER_Z, 4)]))).toEqual({ rotation: QUARTER_Z, position: { x: 4, y: 0, z: 0 } });
  });

  it("should end 100 seconds around the loop: a second into a loop of a second and a half", () => {
    const pose = sampleTrack(buildTrack(0, [key(0, STILL, 0), key(1.5, QUARTER_Z, 3)]));

    // Two thirds of the way from no turn to a quarter turn is a turn of 60 degrees: the sine and the cosine of 30.
    expect(round([pose.rotation.x, pose.rotation.y, pose.rotation.z, pose.rotation.w])).toEqual([0, 0, 0.5, 0.86603]);
    expect(pose.position?.x).toBeCloseTo(2, 5);
  });

  it("should find the two keys around the instant in a track of several", () => {
    // The first key is at 0.5 and the loop is 3.5 long: the bone ends at 100.5 around it, which is 2.5,
    // a third of the way from the key at 2 to the key at 3.5.
    const pose = sampleTrack(buildTrack(0, [key(0.5, STILL, 0), key(2, STILL, 30), key(3.5, STILL, 60)]));

    expect(pose.position?.x).toBeCloseTo(40, 4);
  });

  it("should take the way round from the last key to the first as long as the first key is late", () => {
    // The loop is 3.25 long and the bone ends at 101.5 around it, which is 0.75: halfway from the last key back to the first.
    const pose = sampleTrack(buildTrack(0, [key(1.5, STILL, 10), key(3.25, STILL, 20)]));

    expect(pose.position?.x).toBeCloseTo(15, 4);
  });

  it("should end on the first key when the 100 seconds are a whole number of loops", () => {
    expect(sampleTrack(buildTrack(0, [key(0, STILL, 0), key(2, STILL, 8)])).position?.x).toBe(0);
    expect(sampleTrack(buildTrack(0, [key(0, STILL, 0), key(1, STILL, 4), key(2, STILL, 0)])).position?.x).toBe(0);
  });

  it("should give the second of two keys that hold the same rotation", () => {
    expect(sampleTrack(buildTrack(0, [key(0, QUARTER_Z), key(1.5, QUARTER_Z)])).rotation).toEqual(QUARTER_Z);
  });

  it("should go the short way round between two rotations that are more than a quarter turn apart", () => {
    const far = { x: 0, y: 0, z: Math.sin(100 * Math.PI / 180), w: Math.cos(100 * Math.PI / 180) };
    const pose = sampleTrack(buildTrack(0, [key(0, STILL), key(200, far)]));
    const length = Math.hypot(pose.rotation.z, pose.rotation.w);

    // A turn of 200 degrees is one of 160 the other way. Halfway there the bone is turned by 80 the other way.
    expect(pose.rotation.z).toBeLessThan(0);
    expect(round([pose.rotation.z / length, pose.rotation.w / length])).toEqual(round([-Math.sin(40 * Math.PI / 180), Math.cos(40 * Math.PI / 180)]));
  });

  it("should hold no position between two keys of which one has none", () => {
    expect(sampleTrack(buildTrack(0, [key(0, STILL, 1), key(1.5, STILL)])).position).toBeNull();
    expect(sampleTrack(buildTrack(0, [key(0, STILL), key(1.5, STILL)])).position).toBeNull();
  });

  it("should stay on the first key of a track whose keys take no time", () => {
    expect(sampleTrack(buildTrack(0, [key(0, STILL, 1), key(0, QUARTER_Z, 2)]))).toEqual({ rotation: STILL, position: { x: 1, y: 0, z: 0 } });
    expect(sampleTrack(buildTrack(0, [key(0, STILL, 1), key(1e-9, QUARTER_Z, 2)])).position?.x).toBe(1);
  });

  it("should stay on the first key of a track with too many keys for how short its loop is to be walked", () => {
    // A loop of a hundredth of a second is walked when it has two keys, which is ten thousand turns of two steps,
    // and not when it has two thousand, which is twenty million steps.
    const crowded = Array.from({ length: 2000 }, (_, index) => key(index * 0.01 / 1999, index === 0 ? STILL : QUARTER_Z, index + 1));

    expect(sampleTrack(buildTrack(0, [key(0, STILL, 1), key(0.01, STILL, 2)])).position?.x).not.toBe(1);
    expect(sampleTrack(buildTrack(0, crowded))).toEqual({ rotation: STILL, position: { x: 1, y: 0, z: 0 } });
  });

  it("should stay on the first key of a track with a time that is not a number", () => {
    expect(sampleTrack(buildTrack(0, [key(0, STILL, 1), key(Number.NaN, QUARTER_Z, 2)])).position?.x).toBe(1);
    expect(sampleTrack(buildTrack(0, [key(0, STILL, 1), key(Number.POSITIVE_INFINITY, QUARTER_Z, 2)])).position?.x).toBe(1);
  });
});

describe("poseSkin", () => {
  it("should leave the vertices where the skin was made when no bone is turned", () => {
    const geometry = buildLimb();
    const posed = poseSkin(buildSkinClump(geometry), geometry, []);

    expect(round(posed?.positions ?? [])).toEqual([0, 0, 0.5, 0, 0, 1.5, 0, 0, 1]);
    expect(round(posed?.normals ?? [])).toEqual([1, 0, 0, 0, 0, 1, 0, 1, 0]);
  });

  it("should move a vertex by the bone it names, about where the skin puts that bone", () => {
    const geometry = buildLimb();
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [HALF, 0, 0, HALF])]);

    // The second bone is turned a quarter about x, at its joint a unit up: the vertex half a unit above the joint
    // swings to half a unit behind it. The vertex of the first bone and the one at the joint stay.
    expect(round(posed?.positions ?? [])).toEqual([0, 0, 0.5, 0, -0.5, 1, 0, 0, 1]);
  });

  it("should turn a normal the same way, without moving it", () => {
    const geometry = buildLimb();
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [HALF, 0, 0, HALF])]);

    // The normal of the second vertex points up and swings back with its bone. That of the third, which points forward
    // and is moved by both bones by half, ends halfway between forward and up.
    expect(round(posed?.normals ?? [])).toEqual([1, 0, 0, 0, -1, 0, 0, 0.5, 0.5]);
  });

  it("should turn the bones below a bone with it", () => {
    const geometry = buildLimb();
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(0, [HALF, 0, 0, HALF])]);

    expect(round(posed?.positions ?? [])).toEqual([0, -0.5, 0, 0, -1.5, 0, 0, -1, 0]);
  });

  it("should put the first bone where its track has it, and at the origin when its track holds no position", () => {
    const geometry = buildLimb();
    const clump = buildSkinClump(geometry);

    expect(round(poseSkin(clump, geometry, [buildHold(0, [0, 0, 0, 1], { x: 0, y: 0, z: 5 })])?.positions ?? [])).toEqual([0, 0, 5.5, 0, 0, 6.5, 0, 0, 6]);
    expect(round(poseSkin(clump, geometry, [buildHold(0, [0, 0, 0, 1])])?.positions ?? [])).toEqual([0, 0, 0.5, 0, 0, 1.5, 0, 0, 1]);
  });

  it("should put another bone where its track has it when the track holds positions", () => {
    const geometry = buildLimb();
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [0, 0, 0, 1], { x: 2, y: 0, z: 1 })]);

    expect(round(posed?.positions ?? [])).toEqual([0, 0, 0.5, 2, 0, 1.5, 1, 0, 1]);
  });

  it("should not take the place of a bone from its frame, nor the place of the skin from the root", () => {
    const geometry = buildLimb();
    const clump = buildSkinClump(geometry);
    const moved = { ...clump, frames: clump.frames.map(frame => ({ ...frame, matrix: moveTo(-9, 4, 2) })) };

    expect(poseSkin(moved, geometry, [buildHold(1, [HALF, 0, 0, HALF])])).toEqual(poseSkin(clump, geometry, [buildHold(1, [HALF, 0, 0, HALF])]));
  });

  it("should start from the frame above the one that holds the list of the bones", () => {
    const geometry = buildLimb();
    const bones = buildBones([0, EBoneFlag.NO_CHILDREN]);
    const clump = buildClump([buildFrame("walker"), buildFrame("above", 0, moveTo(0, 0, 10)), buildFrame("pelvis", 1, moveTo(1, 1, 1), 0, bones), buildFrame("spine", 2, moveTo(1, 1, 1), 1)], [geometry]);

    expect(round(poseSkin(clump, geometry, [])?.positions ?? [])).toEqual([0, 0, 10.5, 0, 0, 11.5, 0, 0, 11]);
  });

  it("should start from where the model stands when the root itself holds the list of the bones", () => {
    const geometry = buildLimb();
    const clump = buildClump([buildFrame("pelvis", null, moveTo(4, 4, 4), 0, buildBones([0, EBoneFlag.NO_CHILDREN]))], [geometry]);

    expect(round(poseSkin(clump, geometry, [buildHold(1, [HALF, 0, 0, HALF])])?.positions ?? [])).toEqual([0, 0, 0.5, 0, -0.5, 1, 0, 0, 1]);
  });

  it("should take a bone the skin has no matrix for to stand where the model does", () => {
    // The list has three bones and the skin matrices for two: the third bone moves nothing of this skin,
    // and the walk goes on over it all the same.
    const geometry = buildLimb();
    const posed = poseSkin(buildSkinClump(geometry, [0, EBoneFlag.HAS_SIBLING | EBoneFlag.NO_CHILDREN, EBoneFlag.NO_CHILDREN]), geometry, [buildHold(1, [HALF, 0, 0, HALF]), buildHold(2, [HALF, 0, 0, HALF])]);

    expect(round(posed?.positions ?? [])).toEqual([0, 0, 0.5, 0, -0.5, 1, 0, 0, 1]);
  });

  it("should take the bones and the weights a skin does not hold for a vertex to be the first bone and no weight", () => {
    const limb = buildLimb();
    const skin = { ...buildSkinData([moveTo(0, 0, 0), moveTo(0, 0, -1)], [[[0, 1]]]), boneIndices: new Uint8Array([1, 0, 0, 0]), weights: new Float32Array([1, 0, 0, 0]) };
    const geometry = { ...limb, skin };
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [0, 0, 0, 1], { x: 4, y: 0, z: 1 })]);

    // The first vertex is moved by the second bone. The skin holds nothing for the two others: they are left at the origin.
    expect(round(posed?.positions ?? [])).toEqual([4, 0, 0.5, 0, 0, 0, 0, 0, 0]);
  });

  it("should move what there is of a list of positions that does not end on a whole vertex", () => {
    const limb = buildLimb();
    const geometry = { ...limb, positions: new Float32Array([0, 0, 0.5, 7]) };

    expect(round(poseSkin(buildSkinClump(geometry), geometry, [])?.positions ?? [])).toEqual([0, 0, 0.5, 7]);
  });

  it("should bring a rotation to a length of 1, and take one of no length for no turn", () => {
    const geometry = buildLimb();
    const clump = buildSkinClump(geometry);

    expect(round(poseSkin(clump, geometry, [buildHold(1, [3, 0, 0, 3])])?.positions ?? [])).toEqual([0, 0, 0.5, 0, -0.5, 1, 0, 0, 1]);
    expect(round(poseSkin(clump, geometry, [buildHold(1, [0, 0, 0, 0])])?.positions ?? [])).toEqual([0, 0, 0.5, 0, 0, 1.5, 0, 0, 1]);
  });

  it("should walk the list of the bones as a tree: a bone after a leaf hangs on the bone that was last kept", () => {
    // A root, a first branch with a bone below it, and a second branch: the second hangs on the root, not on the first.
    const flags = [0, EBoneFlag.HAS_SIBLING, EBoneFlag.NO_CHILDREN, EBoneFlag.NO_CHILDREN];
    const skin = buildSkinData([moveTo(0, 0, 0), moveTo(-1, 0, 0), moveTo(-2, 0, 0), moveTo(0, -1, 0)], [[[1, 1]], [[2, 1]], [[3, 1]]]);
    const geometry = buildGeometry({ positions: [[1.5, 0, 0], [2.5, 0, 0], [0, 1.5, 0]], triangles: [[0, 1, 2]], skin });
    const posed = poseSkin(buildSkinClump(geometry, flags), geometry, [buildHold(1, [0, 0, HALF, HALF])]);

    // The first branch is turned a quarter about z at (1, 0, 0): its own vertex and that of the bone below it swing round.
    // The vertex of the second branch stays.
    expect(round(posed?.positions ?? [])).toEqual([1, 0.5, 0, 1, 1.5, 0, 0, 1.5, 0]);
  });

  it("should leave a bone that is a leaf and has a brother out of the line its brother hangs on", () => {
    const flags = [0, EBoneFlag.HAS_SIBLING | EBoneFlag.NO_CHILDREN, EBoneFlag.NO_CHILDREN];
    const skin = buildSkinData([moveTo(0, 0, 0), moveTo(-1, 0, 0), moveTo(0, -1, 0)], [[[1, 1]], [[2, 1]], [[2, 1]]]);
    const geometry = buildGeometry({ positions: [[1.5, 0, 0], [0, 1.5, 0], [0, 2, 0]], triangles: [[0, 1, 2]], skin });
    const posed = poseSkin(buildSkinClump(geometry, flags), geometry, [buildHold(1, [0, 0, HALF, HALF])]);

    expect(round(posed?.positions ?? [])).toEqual([1, 0.5, 0, 0, 1.5, 0, 0, 2, 0]);
  });

  it("should scale the weights of a vertex so that they add up to 1", () => {
    const geometry = buildGeometry({ positions: [[0, 0, 1]], triangles: [], skin: buildSkinData([moveTo(0, 0, 0), moveTo(0, 0, -1)], [[[0, 0.2], [1, 0.2]]]) });
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [0, 0, 0, 1], { x: 4, y: 0, z: 1 })]);

    expect(round(posed?.positions ?? [])).toEqual([2, 0, 1]);
  });

  it("should move a vertex by its first bone alone, at full weight, in a skin of one weight", () => {
    const geometry = buildLimb({ maxWeights: 1 });
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [0, 0, 0, 1], { x: 4, y: 0, z: 1 })]);

    // The vertex at the joint names the first bone first: it stays, where half of the second bone would move it by 2.
    expect(round(posed?.positions ?? [])).toEqual([0, 0, 0.5, 4, 0, 1.5, 0, 0, 1]);
  });

  it("should move every vertex by the one bone a skin of one weight uses", () => {
    const geometry = buildLimb({ maxWeights: 1, usedBones: new Uint8Array([1]) });
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [0, 0, 0, 1], { x: 4, y: 0, z: 1 })]);

    expect(round(posed?.positions ?? [])).toEqual([4, 0, 0.5, 4, 0, 1.5, 4, 0, 1]);
  });

  it("should blend the first two bones alone in a skin of two weights", () => {
    const skin = buildSkinData([moveTo(0, 0, 0), moveTo(0, 0, 0), moveTo(0, 0, 0)], [[[0, 0.25], [1, 0.25], [2, 0.5]]], { maxWeights: 2 });
    const geometry = buildGeometry({ positions: [[0, 0, 0]], triangles: [], skin });
    const tracks = [buildHold(1, [0, 0, 0, 1], { x: 4, y: 0, z: 0 }), buildHold(2, [0, 0, 0, 1], { x: 0, y: 8, z: 0 })];
    const posed = poseSkin(buildSkinClump(geometry, [0, EBoneFlag.HAS_SIBLING | EBoneFlag.NO_CHILDREN, EBoneFlag.NO_CHILDREN]), geometry, tracks);

    expect(round(posed?.positions ?? [])).toEqual([1, 0, 0]);
  });

  it("should count the third bone only when its weight is above 0, and the fourth only when the third counted", () => {
    const still = [moveTo(0, 0, 0), moveTo(0, 0, 0), moveTo(0, 0, 0), moveTo(0, 0, 0)];
    const flags = [0, EBoneFlag.HAS_SIBLING | EBoneFlag.NO_CHILDREN, EBoneFlag.HAS_SIBLING | EBoneFlag.NO_CHILDREN, EBoneFlag.NO_CHILDREN];
    const tracks = [buildHold(2, [0, 0, 0, 1], { x: 8, y: 0, z: 0 }), buildHold(3, [0, 0, 0, 1], { x: 0, y: 8, z: 0 })];
    const all = buildGeometry({ positions: [[0, 0, 0]], triangles: [], skin: buildSkinData(still, [[[0, 0.25], [1, 0.25], [2, 0.25], [3, 0.25]]]) });
    const skipped = buildGeometry({ positions: [[0, 0, 0]], triangles: [], skin: buildSkinData(still, [[[0, 0.25], [1, 0.25], [2, 0], [3, 0.5]]]) });

    expect(round(poseSkin(buildSkinClump(all, flags), all, tracks)?.positions ?? [])).toEqual([2, 2, 0]);
    expect(round(poseSkin(buildSkinClump(skipped, flags), skipped, tracks)?.positions ?? [])).toEqual([0, 0, 0]);
  });

  it("should move a vertex by its first bone alone when that bone has all of the weight", () => {
    const skin = buildSkinData([moveTo(0, 0, 0), moveTo(0, 0, 0)], [[[1, 1]]]);
    const geometry = buildGeometry({ positions: [[0, 0, 0]], triangles: [], skin });
    const posed = poseSkin(buildSkinClump(geometry), geometry, [buildHold(1, [0, 0, 0, 1], { x: 4, y: 0, z: 0 })]);

    expect(round(posed?.positions ?? [])).toEqual([4, 0, 0]);
  });

  it("should leave a vertex where it is for a bone the skin does not have", () => {
    const geometry = buildGeometry({ positions: [[1, 2, 3]], triangles: [], skin: buildSkinData([moveTo(0, 0, 0), moveTo(0, 0, -1)], [[[9, 1]]]) });

    expect(round(poseSkin(buildSkinClump(geometry), geometry, [buildHold(0, [HALF, 0, 0, HALF])])?.positions ?? [])).toEqual([1, 2, 3]);
  });

  it("should take the weights as they are when they add up to nothing", () => {
    const geometry = buildGeometry({ positions: [[1, 2, 3]], triangles: [], skin: buildSkinData([moveTo(0, 0, 0)], [[[0, 0]]]) });

    expect(round(poseSkin(buildSkinClump(geometry, [EBoneFlag.NO_CHILDREN]), geometry, [])?.positions ?? [])).toEqual([0, 0, 0]);
  });

  it("should take a matrix of the skin that nothing undoes for a bone at the origin", () => {
    const flat = { ...moveTo(0, 0, -1), at: { x: 0, y: 0, z: 0 } };
    const geometry = buildGeometry({ positions: [[0, 0, 0.5]], triangles: [], skin: buildSkinData([moveTo(0, 0, 0), flat], [[[0, 1]]]) });

    expect(round(poseSkin(buildSkinClump(geometry), geometry, [])?.positions ?? [])).toEqual([0, 0, 0.5]);
  });

  it("should give no normals for a geometry without them", () => {
    const limb = buildLimb();
    const geometry = { ...limb, normals: null };

    expect(poseSkin(buildSkinClump(geometry), geometry, [])?.normals).toBeNull();
  });

  it("should not pose a geometry with no skin, nor a clump with no list of bones", () => {
    const plain = buildSquare(1);
    const limb = buildLimb();

    expect(poseSkin(buildSkinClump(plain), plain, [])).toBeNull();
    expect(poseSkin(buildClump([buildFrame("walker"), buildFrame("pelvis", 0, moveTo(0, 0, 0), 0)], [limb]), limb, [])).toBeNull();
  });
});
