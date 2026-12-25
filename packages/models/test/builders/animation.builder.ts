import { join, toBytes, toField, toFloats, toText } from "./bytes.builder.ts";



/**
 * @description
 * A key of a test track, as whole numbers of the file or as floats, by the kind of the track:
 * a rotation of four numbers, a moment, and a position of three where the kind has one
 */
export type TTestKey = ReadonlyArray<number>;

/**
 * @description
 * What a test track is built from
 */
export interface ITrackInit {

  /**
   * @description
   * The name of the bone, empty when left out
   */
  readonly bone?: string;

  /**
   * @description
   * The kind of the keys, 3 for packed rotations when left out
   */
  readonly kind?: number;

  /**
   * @description
   * The number of the bone, 0 when left out
   */
  readonly boneId?: number;

  /**
   * @description
   * The keys
   */
  readonly keys: ReadonlyArray<TTestKey>;

  /**
   * @description
   * How many keys the track says it has, which is as many as it is given when left out
   */
  readonly count?: number;
}

/**
 * @description
 * What a test animation is built from
 */
export interface IAnimationInit {

  /**
   * @description
   * The name of the animation, or the bytes of its field
   */
  readonly name: ArrayLike<number> | string;

  /**
   * @description
   * Its tracks
   */
  readonly tracks: ReadonlyArray<ITrackInit>;

  /**
   * @description
   * How many tracks the animation says it has, which is as many as it is given when left out
   */
  readonly count?: number;
}

/**
 * @description
 * Build a track: the name of its bone, the kind and the number of its keys, the number of its bone, then the keys.
 * A key of the kinds 1 and 2 is written as floats, and one of any other as whole numbers of 16 bits.
 *
 * @param init - What the track is built from
 * @returns The bytes of the track
 */
function buildTrack(init: ITrackInit): Uint8Array<ArrayBuffer> {
  const kind = init.kind ?? 3;
  const keys = init.keys.map(key => kind === 1 || kind === 2 ? toFloats(...key) : key.flatMap(value => toBytes(value, 2)));

  return join(toField(init.bone ?? "", 24), toBytes(kind, 4), toBytes(init.count ?? keys.length, 4), toBytes(init.boneId ?? 0, 4), ...keys);
}

/**
 * @description
 * Build an animation file: its tag, the length of what follows, the name of its block, the number of its animations,
 * then each with its tracks. The form ANP3 has two more numbers an animation, which hold what nothing reads.
 *
 * @param animations - The animations of the file
 * @param tag - The four characters the file starts with
 * @param count - How many animations the file says it has, which is as many as it is given when left out
 * @returns The bytes of the file
 */
export function buildAnimationFile(animations: ReadonlyArray<IAnimationInit>, tag: string = "ANP3", count: number = animations.length): Uint8Array<ArrayBuffer> {
  const bodies = animations.map(({ name, tracks, count: trackCount }) => join(
    toField(name, 24),
    toBytes(trackCount ?? tracks.length, 4),
    tag === "ANP3" ? [...toBytes(999, 4), ...toBytes(1, 4)] : [],
    ...tracks.map(buildTrack),
  ));
  const body = join(toField("block", 24), toBytes(count, 4), ...bodies);

  return join(toText(tag), toBytes(body.length, 4), body);
}
