import type { TNullable, TResult } from "@eoussama/core";
import type { AssetError, IChunk } from "@satd/assets";

import type { TModelFileErrorCode } from "../enums/index.ts";
import type { IExtension } from "../types/index.ts";

import { EAssetErrorCode, EChunkType, findChunk, readChunk } from "@satd/assets";

import { EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";



/**
 * @description
 * What the reader of chunks can find wrong besides bytes that end early, each under the code a model file has for it
 */
const CHUNK_ERROR_CODES: Readonly<Partial<Record<string, TModelFileErrorCode>>> = {
  [EAssetErrorCode.OVERRUN]: EModelFileErrorCode.OVERRUN,
  [EAssetErrorCode.MISSING_CHUNK]: EModelFileErrorCode.MISSING_CHUNK,
  [EAssetErrorCode.UNSUPPORTED_VERSION]: EModelFileErrorCode.UNSUPPORTED_VERSION,
};

/**
 * @description
 * Make the error of the reader of chunks, which a model file shares with a texture dictionary, into one of a model file
 *
 * @param error - What the reader of chunks found wrong
 * @returns The same problem at the same place, as an error of a model file
 */
function toModelFileError(error: AssetError): ModelFileError {
  return new ModelFileError(CHUNK_ERROR_CODES[error.code] ?? EModelFileErrorCode.TRUNCATED, error.message.replace(/, at byte \d+$/, ""), error.offset);
}

/**
 * @description
 * Say which chunk a problem is in, on its way out of the reader that found it.
 * The chunk goes in front of the ones the error already names, so that they read from the outermost to the innermost.
 *
 * @param error - The problem, as it was found or as an inner reader handed it on
 * @param chunk - What to call the chunk, such as geometry 2
 * @returns The same problem, in that chunk
 */
export function locate(error: ModelFileError, chunk: string): ModelFileError {
  return new ModelFileError(error.code, error.reason, error.offset, [chunk, ...error.chunks]);
}

/**
 * @description
 * Find the first chunk of a type from a place in the bytes of a model file, the way the game does:
 * the chunks of any other type on the way are skipped by their sizes, and the chunk that is found is refused
 * when a RenderWare the game does not read wrote it.
 *
 * @param bytes - The bytes of the file
 * @param offset - Where to start looking, which is where a chunk starts
 * @param end - Where to stop looking: the end of the chunk that is looked in, or of the file
 * @param type - The type of the chunk to find
 * @returns The chunk, or an error if there is none, if a chunk on the way does not fit, or if the game refuses its version
 */
export function findModelChunk(bytes: Uint8Array, offset: number, end: number, type: number): TResult<ModelFileError, IChunk> {
  const [error, chunk] = findChunk(bytes, offset, end, type);

  return error === null ? [null, chunk] : [toModelFileError(error), null];
}

/**
 * @description
 * Read the chunk that starts at a place in the bytes of a model file, whatever its type and whoever wrote it.
 * The chunk has to fit in what holds it: its header, then as many bytes as the header says follow.
 *
 * @param bytes - The bytes of the file
 * @param offset - Where the header of the chunk starts
 * @param end - Where what holds the chunk ends
 * @returns The chunk, or an error if the bytes end before its header or its content does
 */
export function readModelChunk(bytes: Uint8Array, offset: number, end: number): TResult<ModelFileError, IChunk> {
  const [error, chunk] = readChunk(bytes, offset, end);

  return error === null ? [null, chunk] : [toModelFileError(error), null];
}

/**
 * @description
 * Check that a chunk holds at least as many bytes as what is read from it takes
 *
 * @param chunk - The chunk to check
 * @param size - How many bytes are read from it
 * @param what - What an error calls what is read, such as the struct of a material
 * @returns Null if the chunk is long enough, or the error to return if it is not
 */
export function checkChunkSize(chunk: IChunk, size: number, what: string): TNullable<ModelFileError> {
  const length = chunk.end - chunk.start;

  return length < size
    ? new ModelFileError(EModelFileErrorCode.TRUNCATED, `${what} takes ${size} bytes, and ${length} are there`, chunk.start)
    : null;
}

/**
 * @description
 * Find the struct of a chunk, which holds the chunk's own data, and check that it holds what is read from it
 *
 * @param bytes - The bytes of the file
 * @param parent - The chunk whose struct to find
 * @param size - How many bytes are read from the struct at the least
 * @param owner - What an error calls the chunk, such as the frame list
 * @returns The struct, or an error if the chunk has none or it is too short
 */
export function findStruct(bytes: Uint8Array, parent: IChunk, size: number, owner: string): TResult<ModelFileError, IChunk> {
  const [error, struct] = findModelChunk(bytes, parent.start, parent.end, EChunkType.STRUCT);

  if (error !== null) {
    return [error, null];
  }

  const sizeError = checkChunkSize(struct, size, `The struct of ${owner}`);

  return sizeError === null ? [null, struct] : [sizeError, null];
}

/**
 * @description
 * Find the next extension from a place in the bytes of a model file, and list the additions it holds.
 * The additions are walked by their sizes, whatever they hold. Unlike a chunk the game looks for,
 * an addition is not refused for its version: the game does not look at it.
 *
 * @param bytes - The bytes of the file
 * @param offset - Where to start looking, which is where a chunk starts
 * @param end - Where to stop looking: the end of the chunk the extension is in
 * @returns The extension, or an error if there is none or if one of its additions does not fit in it
 */
export function readExtension(bytes: Uint8Array, offset: number, end: number): TResult<ModelFileError, IExtension> {
  const [error, extension] = findModelChunk(bytes, offset, end, EChunkType.EXTENSION);

  if (error !== null) {
    return [error, null];
  }

  const chunks: Array<IChunk> = [];
  let position = extension.start;

  while (position < extension.end) {
    const [chunkError, chunk] = readModelChunk(bytes, position, extension.end);

    if (chunkError !== null) {
      return [chunkError, null];
    }

    chunks.push(chunk);
    position = chunk.end;
  }

  return [null, { end: extension.end, chunks }];
}
