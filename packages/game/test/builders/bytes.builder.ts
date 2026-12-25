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
  const bytes = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;

  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }

  return bytes;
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
 * Build a chunk of a RenderWare file: its header of 12 bytes, then its content
 *
 * @param type - The type of the chunk
 * @param content - The bytes of its content
 * @returns The bytes of the chunk
 */
export function buildChunk(type: number, content: ArrayLike<number> = []): Uint8Array<ArrayBuffer> {
  return join(toBytes(type, 4), toBytes(content.length, 4), toBytes(LIBRARY_ID, 4), content);
}

/**
 * @description
 * Write numbers as the bytes of little-endian floats of 32 bits
 *
 * @param values - The numbers
 * @returns The bytes, four a number
 */
export function toFloats(...values: ReadonlyArray<number>): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new Float32Array(values).buffer);
}

/**
 * @description
 * Write a text in a field of a fixed size, filled with zero bytes
 *
 * @param text - The text
 * @param size - How many bytes the field takes, which is as many as the text has when left out
 * @returns The bytes of the field
 */
export function toField(text: string, size: number = text.length): Array<number> {
  return Array.from({ length: size }, (_, index) => text.charCodeAt(index) || 0);
}

/**
 * @description
 * Write the lines of one of the game's text files
 *
 * @param lines - The lines
 * @returns The bytes of the file
 */
export function toLines(...lines: ReadonlyArray<string>): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(toField(lines.map(line => `${line}\r\n`).join("")));
}
