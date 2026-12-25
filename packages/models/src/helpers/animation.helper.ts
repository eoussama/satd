import type { TNullable, TResult } from "@eoussama/core";

import type { TAnimationKeyKind } from "../enums/index.ts";
import type { IAnimationEntry, IAnimationKey, IAnimationTrack } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { EAnimationKeyKind, EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";
import { readString, readVector } from "./bytes.helper.ts";



/**
 * @description
 * How many bytes of an animation file hold a name
 */
const NAME_SIZE = 24;

/**
 * @description
 * How many bytes come before the first animation: the tag, the length of what follows, the name of the file's block
 * and the number of its animations
 */
const HEADER_SIZE = 36;

/**
 * @description
 * How many bytes an animation starts with before its tracks, by the tag of the file. The second of the two forms adds
 * the length of all its keys and its flags to the name and the number of tracks, and nothing needs either.
 */
const ANIMATION_SIZES: ReadonlyMap<string, number> = new Map([["ANP2", 28], ["ANP3", 36]]);

/**
 * @description
 * How many bytes a track starts with before its keys: the name of its bone, the kind of its keys, their number,
 * and the number of the bone
 */
const TRACK_SIZE = 36;

/**
 * @description
 * How many bytes a key takes, by its kind. The game reads no key of any other kind, so such a track takes none.
 */
const KEY_SIZES: ReadonlyMap<number, number> = new Map<TAnimationKeyKind, number>([
  [EAnimationKeyKind.ROTATION, 20],
  [EAnimationKeyKind.ROTATION_POSITION, 32],
  [EAnimationKeyKind.PACKED_ROTATION, 10],
  [EAnimationKeyKind.PACKED_ROTATION_POSITION, 16],
]);

/**
 * @description
 * What a packed rotation, a packed moment and a packed position are divided by
 */
const PACKED_SCALES = { rotation: 4096, time: 60, position: 1024 } as const;

/**
 * @description
 * The start of a track: what its keys are and where they lie
 */
interface ITrackHead {

  /**
   * @description
   * The number of the bone the track moves
   */
  readonly boneId: number;

  /**
   * @description
   * The kind of its keys
   */
  readonly kind: number;

  /**
   * @description
   * How many bytes a key takes
   */
  readonly keySize: number;

  /**
   * @description
   * Where its keys start
   */
  readonly start: number;

  /**
   * @description
   * Where its keys end, which is where the next track starts
   */
  readonly end: number;
}

/**
 * @description
 * Check that a run of bytes lies in the file
 *
 * @param view - The bytes of the file
 * @param offset - Where the run starts
 * @param size - How many bytes it takes
 * @param what - What an error calls the run
 * @returns Null if the file holds the run, or the error to return if it ends before
 */
function checkRun(view: DataView, offset: number, size: number, what: string): TNullable<ModelFileError> {
  const left = Math.max(view.byteLength - offset, 0);

  return size > left ? new ModelFileError(EModelFileErrorCode.TRUNCATED, `${what} takes ${size} bytes, and ${left} are there`, offset) : null;
}

/**
 * @description
 * Read a number of things from the file, which cannot be below 0
 *
 * @param view - The bytes of the file
 * @param offset - Where the number is
 * @param what - What an error says there is so many of
 * @returns The number, or an error if it is below 0
 */
function readCount(view: DataView, offset: number, what: string): TResult<ModelFileError, number> {
  const count = view.getInt32(offset, true);

  return count < 0 ? [new ModelFileError(EModelFileErrorCode.INVALID_COUNT, `The number of ${what} is ${count}`, offset), null] : [null, count];
}

/**
 * @description
 * Read the start of a track, and check that the file holds its keys
 *
 * @param view - The bytes of the file
 * @param offset - Where the track starts
 * @returns What the track says of its keys, or an error if the file ends inside it
 */
function readTrackHead(view: DataView, offset: number): TResult<ModelFileError, ITrackHead> {
  const error = checkRun(view, offset, TRACK_SIZE, "The start of a track");

  if (error !== null) {
    return [error, null];
  }

  const kind = view.getInt32(offset + NAME_SIZE, true);
  const keySize = KEY_SIZES.get(kind) ?? 0;
  const [countError, count] = readCount(view, offset + NAME_SIZE + 4, "keys");

  if (countError !== null) {
    return [countError, null];
  }

  const start = offset + TRACK_SIZE;
  const keysError = checkRun(view, start, count * keySize, "The run of keys of a track");

  return keysError === null
    ? [null, { boneId: view.getInt32(offset + NAME_SIZE + 8, true), kind, keySize, start, end: start + count * keySize }]
    : [keysError, null];
}

/**
 * @description
 * Read a key of a track: a rotation, a moment, and for two of the four kinds a position.
 * A packed key holds each as a whole number of 16 bits: a rotation in steps of 1/4096, a moment in sixtieths
 * of a second and a position in steps of 1/1024.
 *
 * @param view - The bytes of the file
 * @param offset - Where the key starts
 * @param kind - The kind of the key
 * @returns The key
 */
function readKey(view: DataView, offset: number, kind: number): IAnimationKey {
  if (kind === EAnimationKeyKind.ROTATION || kind === EAnimationKeyKind.ROTATION_POSITION) {
    return {
      time: view.getFloat32(offset + 16, true),
      rotation: { ...readVector(view, offset), w: view.getFloat32(offset + 12, true) },
      position: kind === EAnimationKeyKind.ROTATION_POSITION ? readVector(view, offset + 20) : null,
    };
  }

  const take = (place: number, scale: number): number => view.getInt16(offset + place * 2, true) / scale;
  const { rotation, time, position } = PACKED_SCALES;

  return {
    time: take(4, time),
    rotation: { x: take(0, rotation), y: take(1, rotation), z: take(2, rotation), w: take(3, rotation) },
    position: kind === EAnimationKeyKind.PACKED_ROTATION_POSITION ? { x: take(5, position), y: take(6, position), z: take(7, position) } : null,
  };
}

/**
 * @description
 * List the animations of an animation file, such as anim/ped.ifp, with where each lies in it. The file is walked
 * to its end by what it says of its tracks, and no key is read.
 * Two forms of the file are read, whose tags are ANP2 and ANP3. The game reads an older one as well, which no file
 * of the game is in that was looked at, and that one is refused here.
 * See "The animation file" in docs/models.md.
 *
 * @param bytes - The bytes of the file
 * @returns The animations in the order of the file, or an error that says what is wrong with the file and where
 */
export function listAnimations(bytes: Uint8Array): TResult<ModelFileError, ReadonlyArray<IAnimationEntry>> {
  const tag = readString(bytes, 0, 4);
  const animationSize = ANIMATION_SIZES.get(tag);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (isNil(animationSize)) {
    return [new ModelFileError(EModelFileErrorCode.NOT_ANIMATIONS, "The file is not one of animations: it does not start with the characters ANP2 or ANP3", 0), null];
  }

  const headerError = checkRun(view, 0, HEADER_SIZE, "The start of the file");

  if (headerError !== null) {
    return [headerError, null];
  }

  const [countError, count] = readCount(view, HEADER_SIZE - 4, "animations");

  if (countError !== null) {
    return [countError, null];
  }

  const entries: Array<IAnimationEntry> = [];
  let position = HEADER_SIZE;

  for (let index = 0; index < count; index++) {
    const startError = checkRun(view, position, animationSize, "The start of an animation");

    if (startError !== null) {
      return [startError, null];
    }

    const [tracksError, trackCount] = readCount(view, position + NAME_SIZE, "tracks");

    if (tracksError !== null) {
      return [tracksError, null];
    }

    entries.push({ name: readString(bytes, position, position + NAME_SIZE), trackCount, offset: position + animationSize });
    position += animationSize;

    for (let track = 0; track < trackCount; track++) {
      const [error, head] = readTrackHead(view, position);

      if (error !== null) {
        return [error, null];
      }

      position = head.end;
    }
  }

  return [null, entries];
}

/**
 * @description
 * Find an animation of a file by its name, the way the game does: the first of the name, without regard to the case
 * of the letters a to z. The list of groups writes IDLE_STANCE where the file has IDLE_stance.
 *
 * @param entries - The animations of the file
 * @param name - The name of the animation
 * @returns The animation, or null when the file has none of the name
 */
export function findAnimation(entries: ReadonlyArray<IAnimationEntry>, name: string): TNullable<IAnimationEntry> {
  const fold = (text: string): string => text.replace(/[a-z]+/g, letters => letters.toUpperCase());
  const wanted = fold(name);

  return entries.find(entry => fold(entry.name) === wanted) ?? null;
}

/**
 * @description
 * Read the tracks of an animation of a file, each with its keys
 *
 * @param bytes - The bytes of the file
 * @param entry - The animation, as the list of the file has it
 * @returns The tracks in the order of the file, or an error if the file does not hold them
 */
export function readAnimation(bytes: Uint8Array, entry: IAnimationEntry): TResult<ModelFileError, ReadonlyArray<IAnimationTrack>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tracks: Array<IAnimationTrack> = [];
  let position = entry.offset;

  for (let index = 0; index < entry.trackCount; index++) {
    const [error, head] = readTrackHead(view, position);

    if (error !== null) {
      return [error, null];
    }

    const { boneId, kind, keySize, start, end } = head;
    const count = keySize === 0 ? 0 : (end - start) / keySize;

    tracks.push({ boneId, keys: Array.from({ length: count }, (_, key) => readKey(view, start + key * keySize, kind)) });
    position = end;
  }

  return [null, tracks];
}
