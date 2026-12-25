import type { TNullable, TResult } from "@eoussama/core";
import type { IChunk } from "@satd/assets";

import type { IAtomic, IClump, IGeometry } from "../types/index.ts";

import { EChunkType } from "@satd/assets";

import { EModelChunkType, EModelExtensionType, EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";
import { findModelChunk, findStruct, locate, readExtension } from "./chunk.helper.ts";
import { readFrames } from "./frame.helper.ts";
import { readGeometry } from "./geometry.helper.ts";



/**
 * @description
 * How long the struct of a clump is, in bytes: the numbers of its atomics, of its lights and of its cameras
 */
const CLUMP_STRUCT_SIZE = 12;

/**
 * @description
 * How long the count in the struct of a geometry list is, in bytes
 */
const COUNT_SIZE = 4;

/**
 * @description
 * How long the struct of an atomic is, in bytes: its frame, its geometry, its flags, and a value that is not used
 */
const ATOMIC_STRUCT_SIZE = 16;

/**
 * @description
 * How long the number is by which an atomic asks for one of the game's ways of drawing, in bytes
 */
const PIPELINE_SIZE = 4;

/**
 * @description
 * Read the geometries of a clump from its geometry list: a count, then the chunk of each geometry.
 * A count that is not above 0 is a list of no geometries, as it is for the engine.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the geometry list
 * @returns The geometries in the order of the list, or an error that says what is wrong and where
 */
function readGeometries(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, Array<IGeometry>> {
  const [structError, struct] = findStruct(bytes, chunk, COUNT_SIZE, "the geometry list");

  if (structError !== null) {
    return [structError, null];
  }

  const count = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getInt32(struct.start, true);
  const geometries: Array<IGeometry> = [];
  let position = struct.end;

  for (let index = 0; index < count; index++) {
    const [chunkError, geometryChunk] = findModelChunk(bytes, position, chunk.end, EModelChunkType.GEOMETRY);

    if (chunkError !== null) {
      return [locate(chunkError, `geometry ${index}`), null];
    }

    const [geometryError, geometry] = readGeometry(bytes, geometryChunk);

    if (geometryError !== null) {
      return [locate(geometryError, `geometry ${index}`), null];
    }

    geometries.push(geometry);
    position = geometryChunk.end;
  }

  return [null, geometries];
}

/**
 * @description
 * Read the bytes of a number of the game's that an addition holds, the way the game does:
 * as many bytes as the addition has, over a number that starts as 0
 *
 * @param bytes - The bytes of the file
 * @param chunk - The addition that holds the number
 * @returns The number, as an unsigned one of 32 bits
 */
function readPipeline(bytes: Uint8Array, chunk: IChunk): number {
  const value = new Uint8Array(PIPELINE_SIZE);

  value.set(bytes.subarray(chunk.start, Math.min(chunk.end, chunk.start + PIPELINE_SIZE)));

  return new DataView(value.buffer).getUint32(0, true);
}

/**
 * @description
 * Read an atomic: its struct, its own geometry when the clump has no geometry list to take one from,
 * then its extension, which can ask for one of the game's ways of drawing.
 * Like the engine, it reads a struct that is shorter than 16 bytes as if zeros followed it.
 * Unlike the engine, it refuses an atomic that names a frame or a geometry the clump does not have.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the atomic
 * @param frameCount - How many frames the clump has
 * @param geometries - The geometries of the clump, which the atomic's own is added to when it has one
 * @param hasGeometryList - Whether the geometry list of the clump holds geometries, so that atomics hold none
 * @returns The atomic, or an error that says what is wrong with it and where
 */
function readAtomic(bytes: Uint8Array, chunk: IChunk, frameCount: number, geometries: Array<IGeometry>, hasGeometryList: boolean): TResult<ModelFileError, IAtomic> {
  const [structError, struct] = findModelChunk(bytes, chunk.start, chunk.end, EChunkType.STRUCT);

  if (structError !== null) {
    return [structError, null];
  }

  const fields = new Uint8Array(ATOMIC_STRUCT_SIZE);

  fields.set(bytes.subarray(struct.start, Math.min(struct.end, struct.start + ATOMIC_STRUCT_SIZE)));

  const view = new DataView(fields.buffer);
  const frame = view.getInt32(0, true);
  const [geometryError, geometryChunk] = hasGeometryList ? [null, null] : findModelChunk(bytes, struct.end, chunk.end, EModelChunkType.GEOMETRY);

  if (geometryError !== null) {
    return [geometryError, null];
  }

  const [ownError, own] = geometryChunk === null ? [null, null] : readGeometry(bytes, geometryChunk);

  if (ownError !== null) {
    return [ownError, null];
  }

  const geometry = own === null ? view.getInt32(4, true) : geometries.push(own) - 1;

  if (frame < 0 || frame >= frameCount || geometry < 0 || geometry >= geometries.length) {
    return [new ModelFileError(EModelFileErrorCode.INVALID_INDEX, `The atomic names frame ${frame} and geometry ${geometry}, and its clump has ${frameCount} frames and ${geometries.length} geometries`, struct.start), null];
  }

  const [extensionError, extension] = readExtension(bytes, geometryChunk?.end ?? struct.end, chunk.end);

  if (extensionError !== null) {
    return [extensionError, null];
  }

  const pipeline = extension.chunks.findLast(addition => addition.type === EModelExtensionType.PIPELINE);

  return [null, { frame, geometry, flags: view.getInt32(8, true), pipeline: pipeline === undefined ? null : readPipeline(bytes, pipeline) }];
}

/**
 * @description
 * Take the bytes of an addition out of the extension of a clump, as bytes of their own
 *
 * @param bytes - The bytes of the file
 * @param chunks - The additions of the extension
 * @param type - The type of the addition to take
 * @returns The content of the last addition of that type, or null if the extension has none
 */
function takeAddition(bytes: Uint8Array, chunks: ReadonlyArray<IChunk>, type: number): TNullable<Uint8Array> {
  const chunk = chunks.findLast(addition => addition.type === type);

  return chunk === undefined ? null : bytes.slice(chunk.start, chunk.end);
}

/**
 * @description
 * Read what a clump holds: its struct, its frame list, its geometry list, its atomics, then its extension.
 * The lights and the cameras that stand between the atomics and the extension are stepped over.
 *
 * @param bytes - The bytes of the file
 * @param chunk - The chunk of the clump
 * @returns The clump, or an error that says what is wrong and in which of its parts
 */
function readClump(bytes: Uint8Array, chunk: IChunk): TResult<ModelFileError, IClump> {
  const [structError, struct] = findStruct(bytes, chunk, CLUMP_STRUCT_SIZE, "the clump");

  if (structError !== null) {
    return [structError, null];
  }

  const [frameListError, frameList] = findModelChunk(bytes, struct.end, chunk.end, EModelChunkType.FRAME_LIST);

  if (frameListError !== null) {
    return [frameListError, null];
  }

  const [framesError, frames] = readFrames(bytes, frameList);

  if (framesError !== null) {
    return [locate(framesError, "the frame list"), null];
  }

  const [geometryListError, geometryList] = findModelChunk(bytes, frameList.end, chunk.end, EModelChunkType.GEOMETRY_LIST);

  if (geometryListError !== null) {
    return [geometryListError, null];
  }

  const [geometriesError, geometries] = readGeometries(bytes, geometryList);

  if (geometriesError !== null) {
    return [locate(geometriesError, "the geometry list"), null];
  }

  const hasGeometryList = geometries.length > 0;
  const atomicCount = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getInt32(struct.start, true);
  const atomics: Array<IAtomic> = [];
  let position = geometryList.end;

  for (let index = 0; index < atomicCount; index++) {
    const [chunkError, atomicChunk] = findModelChunk(bytes, position, chunk.end, EModelChunkType.ATOMIC);

    if (chunkError !== null) {
      return [locate(chunkError, `atomic ${index}`), null];
    }

    const [atomicError, atomic] = readAtomic(bytes, atomicChunk, frames.length, geometries, hasGeometryList);

    if (atomicError !== null) {
      return [locate(atomicError, `atomic ${index}`), null];
    }

    atomics.push(atomic);
    position = atomicChunk.end;
  }

  const [extensionError, extension] = readExtension(bytes, position, chunk.end);

  if (extensionError !== null) {
    return [extensionError, null];
  }

  return [null, {
    frames,
    geometries,
    atomics,
    collision: takeAddition(bytes, extension.chunks, EModelExtensionType.COLLISION),
    customCollision: takeAddition(bytes, extension.chunks, EModelExtensionType.CUSTOM_COLLISION),
  }];
}

/**
 * @description
 * Read a model from the bytes of a DFF file, as San Andreas for PC writes and reads them.
 * A model is a clump. Like the game, it reads the first clump of the file, skips whatever stands before it,
 * and does not look at what follows it. The chunks are walked by their sizes, and any the format does not ask for
 * is stepped over, whatever it holds.
 * It refuses a file whose clump the game would refuse, and one that names what it does not have,
 * where the game would read whatever its memory held. A damaged model is an error and never a throw.
 * Nothing of what comes back shows the bytes it was read from, so they can be let go of.
 *
 * @param bytes - The bytes of the file
 * @returns The clump, or an error that says what is wrong with the file, in which chunk and where
 */
export function parseClump(bytes: Uint8Array): TResult<ModelFileError, IClump> {
  const [chunkError, chunk] = findModelChunk(bytes, 0, bytes.length, EModelChunkType.CLUMP);

  if (chunkError !== null) {
    return [chunkError, null];
  }

  const [error, clump] = readClump(bytes, chunk);

  return error === null ? [null, clump] : [locate(error, "the clump"), null];
}
