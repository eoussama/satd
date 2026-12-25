import type { TNullable, TResult } from "@eoussama/core";
import type { IChunk } from "@satd/assets";

import type { IBone, IFrame, IMatrix } from "../types/index.ts";

import { EModelExtensionType, EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";
import { readString, readVector } from "./bytes.helper.ts";
import { checkChunkSize, findStruct, locate, readExtension } from "./chunk.helper.ts";



/**
 * @description
 * How long a frame is in the struct of a frame list, in bytes:
 * four rows of three floats, the index of its parent, and a value the game does not use
 */
const FRAME_SIZE = 56;

/**
 * @description
 * How long the count that starts the struct of a frame list is, in bytes
 */
const COUNT_SIZE = 4;

/**
 * @description
 * The version the bones of a frame are written in. The engine refuses any other.
 */
const BONES_VERSION = 0x100;

/**
 * @description
 * How long what every frame of a skin holds about its bone is, in bytes:
 * a version, its bone number, and the number of bones of the list that follows
 */
const BONES_HEADER_SIZE = 12;

/**
 * @description
 * How long what comes between the header and the bones of a list is, in bytes:
 * the flags of the hierarchy and the size of a key of its animations
 */
const BONE_LIST_HEADER_SIZE = 8;

/**
 * @description
 * How long a bone is in a list of bones, in bytes: its bone number, its index and its flags
 */
const BONE_SIZE = 12;

/**
 * @description
 * What the extension of a frame says about it
 */
interface IFrameExtension {

  /**
   * @description
   * The frame's name, which is empty when the extension holds none
   */
  readonly name: string;

  /**
   * @description
   * The frame's bone number, or null when the extension holds none
   */
  readonly boneId: TNullable<number>;

  /**
   * @description
   * The list of the bones of the skin, or null when the extension holds none
   */
  readonly bones: TNullable<ReadonlyArray<IBone>>;
}

/**
 * @description
 * Read the four rows of a frame: where its three axes point and where its origin is, in the space of its parent
 *
 * @param view - The bytes of the file
 * @param offset - Where the first row starts
 * @returns The matrix of the frame
 */
function readFrameMatrix(view: DataView, offset: number): IMatrix {
  return {
    right: readVector(view, offset),
    up: readVector(view, offset + 12),
    at: readVector(view, offset + 24),
    position: readVector(view, offset + 36),
  };
}

/**
 * @description
 * Read what the extension of a frame holds about the bone the frame is: its bone number,
 * and on one frame of a skin the list of all the bones. Like the engine, it refuses a version other than its own.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds the bones
 * @returns The bone number and the list, which is null on a frame that has none, or an error that says what is wrong
 */
function readBones(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, Pick<IFrameExtension, "boneId" | "bones">> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const headerError = checkChunkSize(chunk, BONES_HEADER_SIZE, "The bone of a frame");

  if (headerError !== null) {
    return [headerError, null];
  }

  const version = view.getInt32(chunk.start, true);

  if (version !== BONES_VERSION) {
    return [new ModelFileError(EModelFileErrorCode.UNSUPPORTED_VERSION, `The bone of a frame is written in version 0x${version.toString(16)}, and the engine reads only 0x${BONES_VERSION.toString(16)}`, chunk.start), null];
  }

  const boneId = view.getInt32(chunk.start + 4, true);
  const count = view.getInt32(chunk.start + 8, true);

  if (count <= 0) {
    return [null, { boneId, bones: null }];
  }

  const listError = checkChunkSize(chunk, BONES_HEADER_SIZE + BONE_LIST_HEADER_SIZE + count * BONE_SIZE, `A list of ${count} bones`);

  if (listError !== null) {
    return [listError, null];
  }

  const bones = Array.from({ length: count }, (_, index) => {
    const offset = chunk.start + BONES_HEADER_SIZE + BONE_LIST_HEADER_SIZE + index * BONE_SIZE;

    return { id: view.getInt32(offset, true), index: view.getInt32(offset + 4, true), flags: view.getInt32(offset + 8, true) };
  });

  return [null, { boneId, bones }];
}

/**
 * @description
 * Read what the additions of the extension of a frame say about it: its name, and for a skin its place among the bones.
 * A name is the content of its addition, with no zero byte at its end.
 * Any other addition is stepped over, whatever it holds.
 *
 * @param bytes - The bytes of the file
 * @param chunks - The additions of the extension
 * @returns What the extension says, or an error that says what is wrong with one of its additions
 */
function readFrameExtension(bytes: Uint8Array, chunks: ReadonlyArray<IChunk>): TResult<ModelFileError, IFrameExtension> {
  let extension: IFrameExtension = { name: "", boneId: null, bones: null };

  for (const chunk of chunks) {
    if (chunk.type === EModelExtensionType.FRAME_NAME) {
      extension = { ...extension, name: readString(bytes, chunk.start, chunk.end) };
    }
    else if (chunk.type === EModelExtensionType.BONES) {
      const [error, bones] = readBones(bytes, chunk);

      if (error !== null) {
        return [error, null];
      }

      extension = { ...extension, ...bones };
    }
  }

  return [null, extension];
}

/**
 * @description
 * Read the frames of a clump from its frame list: for each a matrix and a parent in the struct of the list,
 * then an extension that holds its name and, for a skin, its bone.
 * The game attaches a frame to its parent as it reads it, so a parent that does not come before its child is refused,
 * and so is a list of no frames: the first frame is the clump's own.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the frame list
 * @returns The frames in the order of the list, or an error that says what is wrong and where
 */
export function readFrames(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, ReadonlyArray<IFrame>> {
  const [structError, struct] = findStruct(bytes, chunk, COUNT_SIZE, "the frame list");

  if (structError !== null) {
    return [structError, null];
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = view.getInt32(struct.start, true);

  if (count < 1) {
    return [new ModelFileError(EModelFileErrorCode.INVALID_COUNT, `The frame list says it holds ${count} frames, and a clump has at least its own`, struct.start), null];
  }

  const sizeError = checkChunkSize(struct, COUNT_SIZE + count * FRAME_SIZE, `A list of ${count} frames`);

  if (sizeError !== null) {
    return [sizeError, null];
  }

  const frames: Array<IFrame> = [];
  let position = struct.end;

  for (let index = 0; index < count; index++) {
    const offset = struct.start + COUNT_SIZE + index * FRAME_SIZE;
    const parent = view.getInt32(offset + 48, true);

    if (parent >= index) {
      return [locate(new ModelFileError(EModelFileErrorCode.INVALID_INDEX, `The frame names frame ${parent} as its parent, and a parent comes before its children`, offset + 48), `frame ${index}`), null];
    }

    const [extensionError, extension] = readExtension(bytes, position, chunk.end);

    if (extensionError !== null) {
      return [locate(extensionError, `frame ${index}`), null];
    }

    const [additionError, addition] = readFrameExtension(bytes, extension.chunks);

    if (additionError !== null) {
      return [locate(additionError, `frame ${index}`), null];
    }

    frames.push({ ...addition, matrix: readFrameMatrix(view, offset), parent: parent < 0 ? null : parent });
    position = extension.end;
  }

  return [null, frames];
}
