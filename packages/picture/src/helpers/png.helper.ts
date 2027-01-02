/**
 * @description
 * How many bytes a pixel takes: red, green, blue and alpha
 */
export const CHANNELS = 4;

/**
 * @description
 * What a PNG file starts with
 */
export const PNG_SIGNATURE: ReadonlyArray<number> = [137, 80, 78, 71, 13, 10, 26, 10];

/**
 * @description
 * What each byte adds to the check of a chunk, worked out once (RFC 2083, "Sample CRC Code")
 */
const CHECKS: Uint32Array = Uint32Array.from({ length: 256 }, (_, byte) => {
  let check = byte;

  for (let bit = 0; bit < 8; bit++) {
    check = (check & 1) === 1 ? 0xEDB88320 ^ (check >>> 1) : check >>> 1;
  }

  return check;
});

/**
 * @description
 * Put byte sequences one after the other
 *
 * @param parts - The sequences, in order
 * @returns One array that holds them all
 */
export function joinBytes(parts: ReadonlyArray<ArrayLike<number>>): Uint8Array<ArrayBuffer> {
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
 * Work out the check of a chunk, over what it is and what it holds
 *
 * @param body - The bytes of both
 * @returns The check
 */
export function getCheck(body: Uint8Array): number {
  let check = 0xFFFFFFFF;

  for (const byte of body) {
    check = (CHECKS[(check ^ byte) & 0xFF] ?? 0) ^ (check >>> 8);
  }

  return (check ^ 0xFFFFFFFF) >>> 0;
}
