/**
 * @description
 * The library id the chunks of San Andreas files hold, which stands for RenderWare 3.6.0.3
 */
const LIBRARY_ID = 0x1803FFFF;

/**
 * @description
 * Put byte sequences one after the other
 *
 * @param parts - The sequences, in order
 * @returns One array that holds them all
 */
export function join(...parts: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(parts.flatMap(part => Array.from(part)));
}

/**
 * @description
 * Write a number as the bytes of a little-endian integer
 *
 * @param value - The number to write
 * @param size - How many bytes to write it in
 * @returns The bytes, the lowest first
 */
export function toBytes(value: number, size: number): Array<number> {
  return Array.from({ length: size }, (_, index) => Math.floor(value / 2 ** (index * 8)) % 256);
}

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
