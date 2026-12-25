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
 * Write a whole number as the bytes of a little-endian integer.
 * A negative number is written in two's complement, as a signed integer of that size holds it.
 *
 * @param value - The number to write
 * @param size - How many bytes to write it in
 * @returns The bytes, the lowest first
 */
export function toBytes(value: number, size: number): Array<number> {
  const unsigned = value < 0 ? value + 2 ** (size * 8) : value;

  return Array.from({ length: size }, (_, index) => Math.floor(unsigned / 2 ** (index * 8)) % 256);
}

/**
 * @description
 * Write numbers as the bytes of little-endian floats of 32 bits
 *
 * @param values - The numbers to write
 * @returns The bytes, 4 for each number
 */
export function toFloats(...values: ReadonlyArray<number>): Array<number> {
  const view = new DataView(new ArrayBuffer(values.length * 4));

  values.forEach((value, index) => view.setFloat32(index * 4, value, true));

  return Array.from(new Uint8Array(view.buffer));
}

/**
 * @description
 * Write a text as bytes, one for each character
 *
 * @param text - The text, of characters up to U+00FF
 * @returns The bytes
 */
export function toText(text: string): Array<number> {
  return Array.from(text, character => character.charCodeAt(0));
}

/**
 * @description
 * Write a text in a field of a fixed size, filled with zero bytes
 *
 * @param text - The text, or the bytes of the field
 * @param size - How many bytes the field takes
 * @returns The bytes of the field
 */
export function toField(text: ArrayLike<number> | string, size: number): Array<number> {
  const bytes = typeof text === "string" ? toText(text) : Array.from(text);

  return Array.from({ length: size }, (_, index) => bytes[index] ?? 0);
}
