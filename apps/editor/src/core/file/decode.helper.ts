import { tryCatchSync } from "@eoussama/core";



/**
 * @description
 * The marks a file saved as UTF-16 starts with, by which of the two bytes of a character comes first in it
 */
const WIDE_MARKS: ReadonlyArray<readonly [encoding: string, first: number, second: number]> = [
  ["utf-16le", 0xFF, 0xFE],
  ["utf-16be", 0xFE, 0xFF],
];

/**
 * @description
 * Read bytes as text, the way the compiler of Pawn tells the encoding of a file: as UTF-8 when all of it is valid UTF-8,
 * and byte for byte otherwise, which is what a file saved as Windows-1252 is
 *
 * @param bytes - The bytes
 * @returns The text
 */
export function decodeText(bytes: Uint8Array<ArrayBuffer>): string {
  const [error, text] = tryCatchSync(() => new TextDecoder("utf-8", { fatal: true }).decode(bytes));

  return error === null ? text : new TextDecoder("windows-1252").decode(bytes);
}

/**
 * @description
 * Read a file as text, whatever it was saved as: as UTF-16 where it starts with the mark of that, as older editors save what they call Unicode,
 * and as any other text otherwise. A mark at its start is no part of the text.
 *
 * @param file - The file
 * @returns A promise that settles with the text
 */
export async function readText(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const wide = WIDE_MARKS.find(([, first, second]) => bytes[0] === first && bytes[1] === second);

  return wide === undefined ? decodeText(bytes) : new TextDecoder(wide[0]).decode(bytes);
}
