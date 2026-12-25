import type { IVector3 } from "@satd/model";



/**
 * @description
 * Read three floats of 32 bits that follow each other, as the game's files keep a point or a direction
 *
 * @param view - The bytes to read from
 * @param offset - Where the first of the three starts
 * @returns The three numbers, one for each axis
 */
export function readVector(view: DataView, offset: number): IVector3 {
  return {
    x: view.getFloat32(offset, true),
    y: view.getFloat32(offset + 4, true),
    z: view.getFloat32(offset + 8, true),
  };
}

/**
 * @description
 * Read a text from a run of bytes, the way the game takes one: the bytes up to the first zero byte,
 * each taken as one character. What follows that byte is not always zero, and is not part of the text.
 * A run with no zero byte is a text as long as the run.
 *
 * @param bytes - The bytes of the file
 * @param start - Where the run starts
 * @param end - Where the run ends
 * @returns The text
 */
export function readString(bytes: Uint8Array, start: number, end: number): string {
  const run = bytes.subarray(start, end);
  const zero = run.indexOf(0);
  let text = "";

  for (const code of zero === -1 ? run : run.subarray(0, zero)) {
    text += String.fromCharCode(code);
  }

  return text;
}
