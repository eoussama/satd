import type { IChunk } from "@satd/assets";

import { invariant } from "@eoussama/core";
import { readChunk } from "@satd/assets";

import { join, toBytes } from "./bytes.builder.ts";



/**
 * @description
 * The library id the chunks of San Andreas files hold, which stands for RenderWare 3.6.0.3
 */
export const LIBRARY_ID = 0x1803FFFF;

/**
 * @description
 * The library id of a chunk written by RenderWare 3.7.0.2, which is newer than the game's own
 */
export const NEWER_LIBRARY_ID = 0x1C020037;

/**
 * @description
 * The library id of a chunk written by RenderWare 3.3.0.2, which is older than the game reads
 */
export const OLDER_LIBRARY_ID = 0x0C02FFFF;

/**
 * @description
 * The library id of a chunk written by RenderWare 3.4.0.0, the oldest the game reads
 */
export const OLDEST_LIBRARY_ID = 0x1000FFFF;

/**
 * @description
 * Build a chunk: its header of 12 bytes, then its content
 *
 * @param type - The type of the chunk
 * @param content - The bytes of its content
 * @param libraryId - The library id of the chunk, which is that of San Andreas files when left out
 * @returns The bytes of the chunk
 */
export function buildChunk(type: number, content: ArrayLike<number> = [], libraryId: number = LIBRARY_ID): Uint8Array<ArrayBuffer> {
  return join(toBytes(type, 4), toBytes(content.length, 4), toBytes(libraryId, 4), content);
}

/**
 * @description
 * Build a struct, the chunk that holds the data of the chunk it is in
 *
 * @param content - The bytes of its content
 * @param libraryId - The library id of the chunk, which is that of San Andreas files when left out
 * @returns The bytes of the chunk
 */
export function buildStruct(content: ArrayLike<number> = [], libraryId: number = LIBRARY_ID): Uint8Array<ArrayBuffer> {
  return buildChunk(0x01, content, libraryId);
}

/**
 * @description
 * Build an extension, the chunk that holds the additions of the chunk it is in
 *
 * @param additions - The chunks of its additions, in order
 * @returns The bytes of the chunk
 */
export function buildExtension(...additions: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  return buildChunk(0x03, join(...additions));
}

/**
 * @description
 * Tell where the content of a chunk lies in bytes a test built, which is what a reader is handed
 *
 * @param bytes - The bytes the chunk is in
 * @param offset - Where the header of the chunk starts, which is the start of the bytes when left out
 * @returns The chunk
 */
export function openChunk(bytes: Uint8Array, offset: number = 0): IChunk {
  const [error, chunk] = readChunk(bytes, offset, bytes.length);

  invariant(error === null && chunk !== null, "A test built a chunk that does not fit in its bytes");

  return chunk;
}
