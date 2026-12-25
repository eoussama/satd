import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";
import type { IBone, IClump, IGeometry, IMatrix, ISkin } from "@satd/models";

import type { IAnimationTrack, IBonePose, IPosedSkin, IQuaternion } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EBoneFlag } from "@satd/models";

import { ANIMATION_STEP, IDENTITY_MATRIX } from "../consts/index.ts";
import { toFrameMatrices } from "./frame.helper.ts";
import { invertMatrix, multiplyMatrices, toQuaternionMatrix, transformPoint, transformVector } from "./matrix.helper.ts";



/**
 * @description
 * The rotation that turns nothing, which a bone with no track has
 */
const NO_TURN: IQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * @description
 * Where the first bone of a skin is when its track holds no position
 */
const ORIGIN: IVector3 = { x: 0, y: 0, z: 0 };

/**
 * @description
 * How many bones a vertex of a skin names, and how many weights it has
 */
const SLOTS = 4;

/**
 * @description
 * The most steps from key to key a track is walked for in the step of the client. A track that would take more
 * has too many keys for how short its loop is: the game itself would be stopped by it for as long.
 */
const MAX_STEPS = 2 ** 20;

/**
 * @description
 * Blend two rotations the way the game does between two keys: along the shortest arc from one to the other.
 * The angle between them is found once, as a 32-bit float, and an angle of more than a quarter turn is taken
 * the other way round. Two keys with no angle between them give the second.
 *
 * @param from - The rotation of the key before the instant
 * @param to - The rotation of the key after it
 * @param share - How far the instant lies from the first key toward the second, from 0 to 1
 * @returns The rotation at the instant, which is not brought to a length of 1
 */
function blendRotations(from: IQuaternion, to: IQuaternion, share: number): IQuaternion {
  const cosine = Math.min(Math.fround(from.x * to.x + from.y * to.y + from.z * to.z + from.w * to.w), 1);
  const angle = Math.fround(Math.acos(Math.max(cosine, -1)));

  if (angle === 0) {
    return to;
  }

  const scale = 1 / Math.fround(Math.sin(angle));
  const arc = angle > Math.PI / 2 ? Math.fround(Math.PI - angle) : angle;
  const first = Math.fround(Math.sin((1 - share) * arc)) * scale;
  const second = Math.fround(Math.sin(share * arc)) * scale * (angle > Math.PI / 2 ? -1 : 1);

  return {
    x: first * from.x + second * to.x,
    y: first * from.y + second * to.y,
    z: first * from.z + second * to.z,
    w: first * from.w + second * to.w,
  };
}

/**
 * @description
 * Find where a track has its bone once the client has stepped the animation by 100 seconds, the way the game
 * walks a track: from its first key, each key lasting until the next, and the way round from the last key
 * to the first lasting as long as the first key is late. The times are added up as 32-bit floats, as the game does.
 * A track with one key stays on it. A track with no key, or whose keys take no time to speak of for their number
 * or hold a time that is not a number, has no loop to go around: the first key stands for it, or no rotation without one.
 * See "Which instant" in docs/models.md.
 *
 * @param track - The track of a bone
 * @returns The rotation and the position of the bone at that instant
 */
export function sampleTrack(track: IAnimationTrack): IBonePose {
  const { keys } = track;
  const steps = keys.map((key, index) => ({ key, span: Math.fround(key.time - (keys[index - 1]?.time ?? 0)) }));
  const [first, second, ...others] = steps;
  const length = steps.reduce((sum, step) => sum + step.span, 0);

  if (isNil(first)) {
    return { rotation: NO_TURN, position: null };
  }

  if (isNil(second) || !(length * MAX_STEPS > ANIMATION_STEP * keys.length) || !Number.isFinite(length)) {
    return { rotation: first.key.rotation, position: first.key.position };
  }

  // The bone starts on its way from the first key to the second, and goes on from key to key, around and around.
  const loop = [...others, first, second];
  let before = first;
  let after = second;
  let left = Math.fround(second.span - ANIMATION_STEP);

  while (left <= 0) {
    for (const step of loop) {
      if (left > 0) {
        break;
      }

      before = after;
      after = step;
      left = Math.fround(left + step.span);
    }
  }

  const share = Math.fround((after.span - left) / after.span);
  const between = (from: number, to: number): number => from + (to - from) * share;
  const start = before.key.position;
  const end = after.key.position;

  return {
    rotation: blendRotations(before.key.rotation, after.key.rotation, share),
    position: isDefined(start) && isDefined(end) ? { x: between(start.x, end.x), y: between(start.y, end.y), z: between(start.z, end.z) } : null,
  };
}

/**
 * @description
 * Bring a rotation to a length of 1, as the game does before it makes a matrix of it.
 * A rotation of no length, which is what a bone with nothing to turn it has, becomes the one that turns nothing.
 *
 * @param rotation - The rotation
 * @returns The rotation with a length of 1
 */
function normalize(rotation: IQuaternion): IQuaternion {
  const length = Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w);

  return length > 0 && Number.isFinite(length)
    ? { x: rotation.x / length, y: rotation.y / length, z: rotation.z / length, w: rotation.w / length }
    : NO_TURN;
}

/**
 * @description
 * A bone of a skin as the skin has it: what its place in the list of the bones says of it, the matrix of the skin
 * that takes a vertex into its space, and where it is in the bone above it in the pose the skin was made in
 */
interface IBoundBone {

  /**
   * @description
   * The bone number, by which the tracks of an animation name the bone. It is -1 for what stands above the first bone.
   */
  readonly id: number;

  /**
   * @description
   * The flags of the bone, which say how the walk of the list goes on after it
   */
  readonly flags: number;

  /**
   * @description
   * The matrix of the skin for the bone
   */
  readonly matrix: IMatrix;

  /**
   * @description
   * Where the bone is in the bone above it
   */
  readonly position: IVector3;
}

/**
 * @description
 * A bone of a skin in a pose
 */
interface IPosedBone {

  /**
   * @description
   * Where the bone is in the space of the root of the clump
   */
  readonly world: IMatrix;

  /**
   * @description
   * The matrix that takes a vertex from where its file has it to where the pose puts it by this bone
   */
  readonly matrix: IMatrix;
}

/**
 * @description
 * Walk the list of the bones of a skin, which is their tree written out in one line, and give each bone what
 * the bone above it hands down. The flags of a bone say how the walk goes on: a bone with a brother that comes later
 * has what was handed to it kept, and a bone with no children gives the walk back what was last kept.
 * See "Bones" in docs/models.md.
 *
 * @param bones - The bones, in the order of the list, each with its flags
 * @param start - What the first bone is handed
 * @param visit - What a bone makes of what it is handed, which is what its children are handed
 * @returns What each bone made, in the order of the list
 */
function walkBones<TBone extends { readonly flags: number }, TValue>(bones: ReadonlyArray<TBone>, start: TValue, visit: (above: TValue, bone: TBone, index: number) => TValue): ReadonlyArray<TValue> {
  const kept: Array<TValue> = [];
  let above = start;

  return bones.map((bone, index) => {
    const own = visit(above, bone, index);

    if ((bone.flags & EBoneFlag.HAS_SIBLING) !== 0) {
      kept.push(above);
    }

    above = (bone.flags & EBoneFlag.NO_CHILDREN) !== 0 ? kept.pop() ?? above : own;

    return own;
  });
}

/**
 * @description
 * Work out the matrix that takes a vertex of a skin from where its file has it to where a pose puts it,
 * for each bone: the matrix of the skin, which takes the vertex into the space of the bone, and then the matrix
 * of the bone in the pose. A bone the animation has a track for takes its rotation from the track, and a bone with none
 * is not turned at all. The first bone takes its position from its track, and any other from its track when the track
 * holds positions. Otherwise its position is where the skin has the bone in the bone above it, in the pose the skin
 * was made in: the game works that out from the skin once, when it gives a ped its model, and the frames
 * of the model file give a bone a number and nothing else. A bone the skin has no matrix for is taken to stand
 * where the model does.
 * See "From a pose to vertices" in docs/models.md.
 *
 * @param clump - The model file of the skin
 * @param skin - The skin of its geometry
 * @param animation - The tracks of the animation
 * @returns The matrix of each bone, in the order of the list, or null when no frame of the clump holds the list
 */
function toBoneMatrices(clump: IClump, skin: ISkin, animation: ReadonlyArray<IAnimationTrack>): TNullable<ReadonlyArray<IMatrix>> {
  const { frames } = clump;
  const holder = frames.find(frame => isDefined(frame.bones));
  const bones = holder?.bones;

  if (isNil(holder) || isNil(bones)) {
    return null;
  }

  // The game keeps the place of a ped in the root of its clump, so the root is the identity whatever its file gives it.
  const placed = toFrameMatrices(frames.map(frame => isNil(frame.parent) ? IDENTITY_MATRIX : frame.matrix), frames.map(frame => frame.parent));
  const origin = placed[holder.parent ?? -1] ?? IDENTITY_MATRIX;
  const bound = walkBones<IBone, IBoundBone>(bones, { id: -1, flags: 0, matrix: IDENTITY_MATRIX, position: ORIGIN }, (above, bone, index) => {
    const matrix = skin.inverseMatrices[index] ?? IDENTITY_MATRIX;

    return { id: bone.id, flags: bone.flags, matrix, position: transformPoint(invertMatrix(matrix)?.position ?? ORIGIN, above.matrix) };
  });
  const posed = walkBones<IBoundBone, IPosedBone>(bound, { world: origin, matrix: origin }, (above, bone, index) => {
    const track = animation.find(candidate => candidate.boneId === bone.id);
    const pose = isDefined(track) ? sampleTrack(track) : null;
    const world = multiplyMatrices(toQuaternionMatrix(normalize(pose?.rotation ?? NO_TURN), pose?.position ?? (index === 0 ? ORIGIN : bone.position)), above.world);

    return { world, matrix: multiplyMatrices(bone.matrix, world) };
  });

  return posed.map(bone => bone.matrix);
}

/**
 * @description
 * List the bones that move a vertex and the weight of each, the way the engine's routine for the skin blends them.
 * The game scales the four weights of a vertex so that they add up to 1. The engine then picks its routine
 * by the most weights the skin says a vertex has: the first bone alone, at full weight, for 1, or the one bone
 * the skin uses when it uses one; the first two for 2; and above that the first two, the third when its weight
 * is above 0 and the fourth when the third counted, or the first alone when its weight is 1 or more.
 * See "Skin" in docs/models.md.
 *
 * @param skin - The skin
 * @param vertex - The number of the vertex
 * @returns The number of each bone that moves the vertex, with its weight
 */
function listInfluences(skin: ISkin, vertex: number): ReadonlyArray<readonly [number, number]> {
  const bones = Array.from({ length: SLOTS }, (_, slot) => skin.boneIndices[vertex * SLOTS + slot] ?? 0);
  const stored = Array.from({ length: SLOTS }, (_, slot) => skin.weights[vertex * SLOTS + slot] ?? 0);
  const sum = stored.reduce((total, weight) => total + weight, 0);
  const [first = 0, second = 0, third = 0, fourth = 0] = sum > 0 ? stored.map(weight => weight / sum) : stored;
  const [a = 0, b = 0, c = 0, d = 0] = bones;

  const [only = a] = skin.usedBones;

  if (skin.maxWeights <= 1) {
    return [[skin.usedBones.length === 1 ? only : a, 1]];
  }

  if (skin.maxWeights === 2) {
    return [[a, first], [b, second]];
  }

  if (first >= 1) {
    return [[a, 1]];
  }

  return [[a, first], [b, second], ...(third > 0 ? [[c, third] as const] : []), ...(third > 0 && fourth > 0 ? [[d, fourth] as const] : [])];
}

/**
 * @description
 * Move one list of vectors of a skin by its bones
 *
 * @param skin - The skin
 * @param values - The vectors as the file has them, three floats each
 * @param matrices - The matrix of each bone
 * @param move - How one matrix moves one vector: as a point, or as a direction
 * @returns The vectors as the pose has them
 */
function blend(skin: ISkin, values: Float32Array, matrices: ReadonlyArray<IMatrix>, move: (vector: IVector3, matrix: IMatrix) => IVector3): Float32Array {
  const moved = new Float32Array(values.length);

  for (let vertex = 0; vertex * 3 < values.length; vertex++) {
    const [x = 0, y = 0, z = 0] = values.subarray(vertex * 3, vertex * 3 + 3);
    const sum = { x: 0, y: 0, z: 0 };

    for (const [bone, weight] of listInfluences(skin, vertex)) {
      const by = move({ x, y, z }, matrices[bone] ?? IDENTITY_MATRIX);

      sum.x += by.x * weight;
      sum.y += by.y * weight;
      sum.z += by.z * weight;
    }

    moved.set([sum.x, sum.y, sum.z].slice(0, values.length - vertex * 3), vertex * 3);
  }

  return moved;
}

/**
 * @description
 * Put the vertices of a skin in the pose the client draws it in: one instant of an animation, 100 seconds on.
 * Each vertex is moved by the bones it names, by the weight of each, and a normal is turned the same way.
 * The matrices of the frames that are the bones play no part, and neither does the frame the atomic hangs on.
 * A bone number of a vertex that the skin has no bone for moves the vertex nowhere.
 * See "A skin" in docs/models.md.
 *
 * @param clump - The model file of the skin
 * @param geometry - The geometry of its atomic
 * @param animation - The tracks of the idle animation of the skin's animation group
 * @returns The vertices in the space of the root of the clump, or null for a geometry with no skin or a clump
 * with no list of bones, which cannot be posed
 */
export function poseSkin(clump: IClump, geometry: IGeometry, animation: ReadonlyArray<IAnimationTrack>): TNullable<IPosedSkin> {
  const { skin, positions, normals } = geometry;
  const matrices = isDefined(skin) ? toBoneMatrices(clump, skin, animation) : null;

  if (isNil(skin) || isNil(matrices)) {
    return null;
  }

  return {
    positions: blend(skin, positions, matrices, transformPoint),
    normals: isDefined(normals) ? blend(skin, normals, matrices, transformVector) : null,
  };
}
