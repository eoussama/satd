import { join, toBytes, toFloats, toText } from "./bytes.builder.ts";
import { buildChunk, buildExtension, buildStruct } from "./chunk.builder.ts";



/**
 * @description
 * The rows of a frame that sits on its parent without a turn: the three axes as they are, and no move
 */
export const IDENTITY: ReadonlyArray<number> = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

/**
 * @description
 * What a test frame is built from. Whatever is left out is what a frame with nothing to say has:
 * no turn and no move, no parent, and an empty extension.
 */
export interface IFrameInit {

  /**
   * @description
   * The twelve floats of the frame: right, up, at and position, three each
   */
  readonly matrix?: ReadonlyArray<number>;

  /**
   * @description
   * The index of the frame's parent, which is -1 for none
   */
  readonly parent?: number;

  /**
   * @description
   * The frame's name, which goes into an addition of its extension
   */
  readonly name?: string;

  /**
   * @description
   * The frame's bone number, which goes into an addition of its extension
   */
  readonly boneId?: number;

  /**
   * @description
   * The bones of the list the frame holds, each as its bone number, its index and its flags
   */
  readonly bones?: ReadonlyArray<readonly [id: number, index: number, flags: number]>;

  /**
   * @description
   * Additions to put in the frame's extension after its name and its bone
   */
  readonly additions?: ReadonlyArray<ArrayLike<number>>;
}

/**
 * @description
 * Build the addition that names a frame: the name itself, with no zero byte at its end
 *
 * @param name - The name of the frame
 * @returns The bytes of the addition
 */
export function buildFrameName(name: string): Uint8Array<ArrayBuffer> {
  return buildChunk(0x0253F2FE, toText(name));
}

/**
 * @description
 * Build the addition that makes a frame a bone: a version, its bone number, and a list of bones when one is given
 *
 * @param boneId - The bone number of the frame
 * @param bones - The bones of the list, each as its bone number, its index and its flags
 * @param version - The version the addition says it is written in
 * @returns The bytes of the addition
 */
export function buildBones(boneId: number, bones: ReadonlyArray<readonly [number, number, number]> = [], version: number = 0x100): Uint8Array<ArrayBuffer> {
  const list = bones.length === 0 ? [] : join(toBytes(0, 4), toBytes(36, 4), ...bones.map(bone => bone.flatMap(value => toBytes(value, 4))));

  return buildChunk(0x11E, join(toBytes(version, 4), toBytes(boneId, 4), toBytes(bones.length, 4), list));
}

/**
 * @description
 * Build the 56 bytes a frame takes in the struct of a frame list
 *
 * @param init - Whatever differs from a frame with nothing to say
 * @returns The bytes of the frame
 */
export function buildFrame(init: IFrameInit = {}): Uint8Array<ArrayBuffer> {
  return join(toFloats(...(init.matrix ?? IDENTITY)), toBytes(init.parent ?? -1, 4), toBytes(0, 4));
}

/**
 * @description
 * Build the extension of a frame: its name, its bone, then whatever a test adds
 *
 * @param init - What the frame is built from
 * @returns The bytes of the extension
 */
export function buildFrameExtension(init: IFrameInit = {}): Uint8Array<ArrayBuffer> {
  return buildExtension(
    ...(init.name === undefined ? [] : [buildFrameName(init.name)]),
    ...(init.boneId === undefined ? [] : [buildBones(init.boneId, init.bones)]),
    ...(init.additions ?? []),
  );
}

/**
 * @description
 * Build a frame list: a struct that counts the frames and holds their matrices and parents,
 * then the extension of each frame, in order
 *
 * @param frames - What each frame is built from
 * @param count - How many frames the struct says there are, which is how many are given when left out
 * @returns The bytes of the chunk
 */
export function buildFrameList(frames: ReadonlyArray<IFrameInit>, count: number = frames.length): Uint8Array<ArrayBuffer> {
  return buildChunk(0x0E, join(
    buildStruct(join(toBytes(count, 4), ...frames.map(frame => buildFrame(frame)))),
    ...frames.map(frame => buildFrameExtension(frame)),
  ));
}
