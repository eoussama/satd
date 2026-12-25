import type { TResult } from "@eoussama/core";

import type { IChunk } from "../types/index.ts";

import { CHUNK_HEADER_SIZE, MAX_LIBRARY_VERSION, MIN_LIBRARY_VERSION } from "../consts/index.ts";
import { EAssetErrorCode } from "../enums/index.ts";
import { AssetError } from "../errors/index.ts";



/**
 * @description
 * Write a RenderWare version the way it is spoken of, such as 3.6.0.3
 *
 * @param version - The version, in the form the game compares
 * @returns The four numbers of the version, with a dot between them
 */
function formatVersion(version: number): string {
  return [version >>> 16, (version >>> 12) & 0xF, (version >>> 8) & 0xF, version & 0xFF].join(".");
}

/**
 * @description
 * Turn the library id of a chunk into the RenderWare version that wrote it, in the form the game compares.
 * A newer file packs the version and a build number into the id, an older one holds the version alone.
 *
 * @param libraryId - The library id, as the header of a chunk holds it
 * @returns The version: 0x36003 for 3.6.0.3, which is what San Andreas files hold
 */
export function toLibraryVersion(libraryId: number): number {
  const isPacked = (libraryId & 0xFFFF0000) !== 0;

  return isPacked
    ? (((libraryId >>> 14) & 0x3FF00) + 0x30000) | ((libraryId >>> 16) & 0x3F)
    : libraryId << 8;
}

/**
 * @description
 * Read the chunk that starts at a place in the bytes of a file.
 * The chunk has to fit in what holds it: its header, then as many bytes as the header says follow.
 *
 * @param bytes - The bytes of the file
 * @param offset - Where the header of the chunk starts
 * @param end - Where what holds the chunk ends: the chunk it is in, or the file
 * @returns The chunk, or an error if the bytes end before its header or its content does
 */
export function readChunk(bytes: Uint8Array, offset: number, end: number): TResult<AssetError, IChunk> {
  const start = offset + CHUNK_HEADER_SIZE;
  const left = Math.min(end, bytes.length) - start;

  if (offset < 0 || left < 0) {
    return [new AssetError(EAssetErrorCode.TRUNCATED, `The header of a chunk takes ${CHUNK_HEADER_SIZE} bytes, and ${Math.max(left + CHUNK_HEADER_SIZE, 0)} are left`, offset), null];
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const size = view.getUint32(offset + 4, true);

  if (size > left) {
    return [new AssetError(EAssetErrorCode.OVERRUN, `A chunk says ${size} bytes follow its header, and ${left} do`, offset), null];
  }

  return [null, {
    type: view.getUint32(offset, true),
    version: toLibraryVersion(view.getUint32(offset + 8, true)),
    start,
    end: start + size,
  }];
}

/**
 * @description
 * Find the first chunk of a type from a place in the bytes of a file, skipping the chunks of any other type.
 * This is how the game looks for a chunk, and why a file can hold chunks the game's own files do not.
 * Like the game, it refuses the chunk it finds when a RenderWare the game does not read wrote it:
 * one older than 3.4.0.0, or newer than the game's own.
 *
 * @param bytes - The bytes of the file
 * @param offset - Where to start looking, which is where a chunk starts
 * @param end - Where to stop looking: the end of the chunk that is looked in, or of the file
 * @param type - The type of the chunk to find
 * @returns The chunk, or an error if there is none, if a chunk on the way does not fit, or if the game refuses its version
 */
export function findChunk(bytes: Uint8Array, offset: number, end: number, type: number): TResult<AssetError, IChunk> {
  let position = offset;

  while (end - position >= CHUNK_HEADER_SIZE) {
    const [error, chunk] = readChunk(bytes, position, end);

    if (error !== null) {
      return [error, null];
    }

    if (chunk.type === type) {
      return chunk.version < MIN_LIBRARY_VERSION || chunk.version > MAX_LIBRARY_VERSION
        ? [new AssetError(EAssetErrorCode.UNSUPPORTED_VERSION, `A chunk was written by RenderWare ${formatVersion(chunk.version)}, and the game reads only ${formatVersion(MIN_LIBRARY_VERSION)} to ${formatVersion(MAX_LIBRARY_VERSION)}`, position), null]
        : [null, chunk];
    }

    position = chunk.end;
  }

  return [new AssetError(EAssetErrorCode.MISSING_CHUNK, `There is no chunk of type 0x${type.toString(16)}`, offset), null];
}
