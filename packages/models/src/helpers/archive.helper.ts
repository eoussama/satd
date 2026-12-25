import type { TNullable, TResult } from "@eoussama/core";

import type { TArchiveEntryKind } from "../enums/index.ts";
import type { IArchive, IArchiveEntry, IByteSource } from "../types/index.ts";

import { isDefined, isNil, toError, tryCatch } from "@eoussama/core";

import {
  ARCHIVE_ENTRY_SIZE,
  ARCHIVE_HEADER_SIZE,
  ARCHIVE_NAME_SIZE,
  ARCHIVE_SECTOR_SIZE,
  ARCHIVE_TAG,
  MAX_ARCHIVE_ENTRIES,
} from "../consts/index.ts";
import { EArchiveEntryKind, EModelFileErrorCode } from "../enums/index.ts";
import { ModelFileError } from "../errors/index.ts";
import { readString } from "./bytes.helper.ts";



/**
 * @description
 * How many bytes of an extension the game looks at
 */
const EXTENSION_LENGTH = 3;

/**
 * @description
 * Bring the letters a to z of a name to upper case, and leave everything else as it is.
 * This is how the game compares the names of the files of an archive.
 *
 * @param name - The name to bring to upper case
 * @returns The name, with no letter from a to z in lower case
 */
function foldCase(name: string): string {
  return name.replace(/[a-z]+/g, letters => letters.toUpperCase());
}

/**
 * @description
 * Tell what a file is from its extension, the way the game does:
 * by the first three bytes after the dot, without regard to the case of the letters a to z
 *
 * @param extension - What follows the dot of the name
 * @returns What the file is, or null for an extension the game does not know
 */
function toKind(extension: string): TNullable<TArchiveEntryKind> {
  const wanted = foldCase(extension.slice(0, EXTENSION_LENGTH));

  return Object.values(EArchiveEntryKind).find(kind => foldCase(kind) === wanted) ?? null;
}

/**
 * @description
 * Read an entry of the directory of an archive.
 * The game puts a zero byte in the last byte of a name before it looks at it, so a name ends at its first zero byte
 * or at the byte before the last. It cuts the name at its first dot, and skips an entry whose name has none or has more than 20 bytes before it.
 * The second of the two needs no test here: a name has 23 bytes at most, so one with 20 or more before its dot
 * has no room left for an extension the game knows.
 * It uses the second length of an entry in place of the first when it is not 0.
 *
 * @param bytes - The bytes of the directory
 * @param view - The same bytes, to read numbers from
 * @param offset - Where the entry starts
 * @returns The entry, or null for one the game skips
 */
function readEntry(bytes: Uint8Array, view: DataView, offset: number): TNullable<IArchiveEntry> {
  const name = readString(bytes, offset + 8, offset + 8 + ARCHIVE_NAME_SIZE - 1);
  const dot = name.indexOf(".");
  const kind = dot === -1 ? null : toKind(name.slice(dot + 1));

  if (isNil(kind)) {
    return null;
  }

  return {
    name: name.slice(0, dot),
    kind,
    offset: view.getUint32(offset, true) * ARCHIVE_SECTOR_SIZE,
    size: (view.getUint16(offset + 6, true) || view.getUint16(offset + 4, true)) * ARCHIVE_SECTOR_SIZE,
  };
}

/**
 * @description
 * Read the entries of the directory of an archive, and leave out the ones the game skips
 *
 * @param bytes - The bytes of the directory alone, which start where the header of the archive ends: 32 for each entry
 * @returns The archive, with its entries in the order of the directory
 */
function readEntries(bytes: Uint8Array): IArchive {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries: Array<IArchiveEntry> = [];

  for (let offset = 0; offset < bytes.length; offset += ARCHIVE_ENTRY_SIZE) {
    const entry = readEntry(bytes, view, offset);

    if (isDefined(entry)) {
      entries.push(entry);
    }
  }

  return { entries };
}

/**
 * @description
 * Read a part of a source, and check that it gave what was asked for.
 * Whatever the reading throws or rejects with is told in the error, and never thrown on.
 *
 * @param source - What to read from
 * @param offset - Where the part starts
 * @param length - How many bytes the part holds
 * @returns The bytes of the part, or an error if the reading failed or gave another number of bytes
 */
async function readRange(source: IByteSource, offset: number, length: number): Promise<TResult<ModelFileError, Uint8Array>> {
  const [error, bytes] = await tryCatch<Error, Uint8Array>(() => source.read(offset, length));

  if (error !== null) {
    return [new ModelFileError(EModelFileErrorCode.READ_FAILED, `The reading of ${length} bytes failed: ${toError(error).message}`, offset), null];
  }

  if (bytes.length !== length) {
    return [new ModelFileError(EModelFileErrorCode.READ_FAILED, `The reading gave ${bytes.length} bytes where ${length} were asked for`, offset), null];
  }

  return [null, bytes];
}

/**
 * @description
 * Tell how many bytes the header and the directory of an archive take together, from the header alone.
 * It is what to read of an archive to learn what the archive holds.
 * The game reads the tag and does nothing with it. A file that does not start with it is refused here all the same,
 * since nothing else in its first bytes tells an archive from any other file.
 *
 * @param bytes - The bytes the archive starts with, 8 of them or more
 * @returns Where the directory ends, in bytes from the start of the archive, or an error if the bytes are not the start of an archive
 */
export function measureArchiveDirectory(bytes: Uint8Array): TResult<ModelFileError, number> {
  if (bytes.length < ARCHIVE_HEADER_SIZE) {
    return [new ModelFileError(EModelFileErrorCode.NOT_AN_ARCHIVE, `The file is not an archive: it is ${bytes.length} bytes long, too short to hold one`, 0), null];
  }

  if (String.fromCharCode(...bytes.subarray(0, ARCHIVE_TAG.length)) !== ARCHIVE_TAG) {
    return [new ModelFileError(EModelFileErrorCode.NOT_AN_ARCHIVE, `The file is not an archive: it does not start with the characters ${ARCHIVE_TAG}`, 0), null];
  }

  const count = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(ARCHIVE_TAG.length, true);

  return [null, ARCHIVE_HEADER_SIZE + count * ARCHIVE_ENTRY_SIZE];
}

/**
 * @description
 * Read what an archive holds from its header and its directory, as San Andreas for PC writes and reads them.
 * Each entry tells a file by its name, what it is by its extension, and where it lies in sectors of 2,048 bytes.
 * Like the game, it leaves out an entry whose name has no dot or has an extension the game does not know.
 * What follows the directory is not looked at, so the bytes can be those of a whole archive or of its start alone.
 *
 * @param bytes - The bytes the archive starts with, up to the end of its directory or beyond
 * @returns The archive, or an error that says what is wrong with the bytes and where
 */
export function parseArchive(bytes: Uint8Array): TResult<ModelFileError, IArchive> {
  const [error, end] = measureArchiveDirectory(bytes);

  if (error !== null) {
    return [error, null];
  }

  if (end > bytes.length) {
    return [new ModelFileError(EModelFileErrorCode.TRUNCATED, `The directory of the archive takes ${end - ARCHIVE_HEADER_SIZE} bytes, and ${bytes.length - ARCHIVE_HEADER_SIZE} are there`, ARCHIVE_HEADER_SIZE), null];
  }

  return [null, readEntries(bytes.subarray(ARCHIVE_HEADER_SIZE, end))];
}

/**
 * @description
 * Find a file of an archive by its name, the way the game does: without regard to the case of the letters a to z,
 * and taking the first of the entries that have the name, since the game does not look at a later one.
 * The game keeps what it finds for each archive in the order it reads them, so of several archives
 * the first that has the file is the one to take it from.
 *
 * @param archive - The archive to look in
 * @param name - The name of the file, without its extension
 * @param kind - What the file is
 * @returns The entry of the file, or null if the archive has none of that name and that kind
 */
export function findArchiveEntry(archive: IArchive, name: string, kind: TArchiveEntryKind): TNullable<IArchiveEntry> {
  const wanted = foldCase(name);

  return archive.entries.find(entry => entry.kind === kind && entry.name.length === wanted.length && foldCase(entry.name) === wanted) ?? null;
}

/**
 * @description
 * Read what an archive holds without reading the archive: its header, then its directory, and nothing of its files.
 * No byte is asked for twice. The directory of the largest archive of the game is under a megabyte.
 * A directory that would not fit in the archive, or that is longer than any game's, is refused before any of it is read:
 * a damaged header could otherwise have the archive read to its end.
 *
 * @param source - The archive, of which parts can be read
 * @returns The archive, or an error that says what is wrong with it or with the reading of it
 */
export async function readArchive(source: IByteSource): Promise<TResult<ModelFileError, IArchive>> {
  const [headerError, header] = await readRange(source, 0, Math.min(ARCHIVE_HEADER_SIZE, source.size));

  if (headerError !== null) {
    return [headerError, null];
  }

  const [sizeError, end] = measureArchiveDirectory(header);

  if (sizeError !== null) {
    return [sizeError, null];
  }

  if (end > source.size) {
    return [new ModelFileError(EModelFileErrorCode.TRUNCATED, `The directory of the archive takes ${end - ARCHIVE_HEADER_SIZE} bytes, and ${source.size - ARCHIVE_HEADER_SIZE} are there`, ARCHIVE_HEADER_SIZE), null];
  }

  if (end > ARCHIVE_HEADER_SIZE + MAX_ARCHIVE_ENTRIES * ARCHIVE_ENTRY_SIZE) {
    return [new ModelFileError(EModelFileErrorCode.INVALID_COUNT, `The number of files of the archive is ${(end - ARCHIVE_HEADER_SIZE) / ARCHIVE_ENTRY_SIZE}, and no more than ${MAX_ARCHIVE_ENTRIES} are read`, ARCHIVE_TAG.length), null];
  }

  const [directoryError, directory] = await readRange(source, ARCHIVE_HEADER_SIZE, end - ARCHIVE_HEADER_SIZE);

  return directoryError === null ? [null, readEntries(directory)] : [directoryError, null];
}

/**
 * @description
 * Read one file out of an archive: the sectors its entry names, and nothing else of the archive.
 * The bytes end in up to 2,047 bytes of filling, which the reader of the file's own format does not look at.
 * An archive that ends before the last sector of the file does gives the bytes it has,
 * and it is for the reader of the file to say whether they are enough.
 *
 * @param source - The archive, of which parts can be read
 * @param entry - The entry of the file
 * @returns The bytes of the file, or an error if the file starts where the archive ends or beyond, or if the reading failed
 */
export async function readArchiveEntry(source: IByteSource, entry: IArchiveEntry): Promise<TResult<ModelFileError, Uint8Array>> {
  if (entry.offset >= source.size) {
    return [new ModelFileError(EModelFileErrorCode.OVERRUN, `The file "${entry.name}.${entry.kind}" starts where its archive ends or beyond: the archive is ${source.size} bytes long`, entry.offset), null];
  }

  return readRange(source, entry.offset, Math.min(entry.size, source.size - entry.offset));
}
