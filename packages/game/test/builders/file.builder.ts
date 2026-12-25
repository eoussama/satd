import type { IGameFile } from "../../src/types/game-file.type.ts";



/**
 * @description
 * Build a file of a listing from the bytes it holds, which it reads whole or in part
 *
 * @param path - The path of the file, as a browser would give it
 * @param bytes - The bytes of the file, none when a test does not read it
 * @param reads - A list the path is added to each time the file is read, for a test that counts the reads
 * @returns The file
 */
export function buildFile(path: string, bytes: ArrayLike<number> = [], reads: Array<string> = []): IGameFile {
  const data = Uint8Array.from(bytes);

  return {
    path,
    size: data.length,
    read: async (offset = 0, length = data.length - offset) => {
      reads.push(path);

      return data.slice(offset, offset + length);
    },
  };
}
