import type { IByteSource } from "../../src/types/byte-source.type.ts";

import { join, toBytes, toField, toText } from "./bytes.builder.ts";



/**
 * @description
 * How long a sector of an archive is, in bytes
 */
const SECTOR = 2048;

/**
 * @description
 * What a test file of an archive is built from.
 * Whatever is left out is what the game's own archives have: the file right after the one before it,
 * as many sectors as its content takes, and a second length of 0.
 */
export interface IArchiveFileInit {

  /**
   * @description
   * The name of the file with its extension, or the bytes of the name field
   */
  readonly name: ArrayLike<number> | string;

  /**
   * @description
   * The bytes of the file
   */
  readonly content?: ArrayLike<number>;

  /**
   * @description
   * The sector the entry says the file starts on
   */
  readonly start?: number;

  /**
   * @description
   * The first length of the entry, in sectors
   */
  readonly sectors?: number;

  /**
   * @description
   * The second length of the entry, in sectors
   */
  readonly realSectors?: number;
}

/**
 * @description
 * What a test archive is built from, besides its files
 */
export interface IArchiveInit {

  /**
   * @description
   * The four characters the archive starts with
   */
  readonly tag?: string;

  /**
   * @description
   * How many entries the header says there are, which is how many are given when left out
   */
  readonly count?: number;
}

/**
 * @description
 * Fill bytes with zeros up to a whole number of sectors
 *
 * @param bytes - The bytes to fill
 * @returns The bytes, followed by as many zero bytes as it takes
 */
function pad(bytes: ArrayLike<number>): Uint8Array<ArrayBuffer> {
  return join(bytes, new Uint8Array((SECTOR - (bytes.length % SECTOR)) % SECTOR));
}

/**
 * @description
 * Build an archive: its header, its directory, zeros up to the next sector, then the files, each on a sector of its own
 *
 * @param files - The files of the archive, in the order of the directory
 * @param init - Whatever differs from an archive of the game
 * @returns The bytes of the archive
 */
export function buildArchive(files: ReadonlyArray<IArchiveFileInit>, init: IArchiveInit = {}): Uint8Array<ArrayBuffer> {
  const contents = files.map(file => pad(file.content ?? []));
  const first = Math.ceil((8 + files.length * 32) / SECTOR);
  const starts = contents.map((_, index) => first + contents.slice(0, index).reduce((sum, content) => sum + content.length / SECTOR, 0));
  const entries = files.map((file, index) => join(
    toBytes(file.start ?? starts[index] ?? 0, 4),
    toBytes(file.sectors ?? (contents[index]?.length ?? 0) / SECTOR, 2),
    toBytes(file.realSectors ?? 0, 2),
    toField(file.name, 24),
  ));

  return join(pad(join(toText(init.tag ?? "VER2"), toBytes(init.count ?? files.length, 4), ...entries)), ...contents);
}

/**
 * @description
 * What a test source keeps of the readings it was asked for
 */
export interface IRecordedSource extends IByteSource {

  /**
   * @description
   * The parts that were read, each as its place and its length, in the order they were asked for
   */
  readonly readings: Array<readonly [offset: number, length: number]>;
}

/**
 * @description
 * Make bytes into a source that reads parts of them the way a file of a browser does:
 * a part that runs beyond the end is cut there.
 *
 * @param bytes - The bytes of the source
 * @returns The source, which notes every reading
 */
export function toSource(bytes: Uint8Array): IRecordedSource {
  const readings: Array<readonly [number, number]> = [];

  return {
    size: bytes.length,
    readings,
    read: async (offset, length) => {
      readings.push([offset, length]);

      return bytes.slice(offset, offset + length);
    },
  };
}
