import type { TListedFileKind } from "../enums/index.ts";
import type { IFileList, IListedFile } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { MAX_LINE_LENGTH } from "../consts/index.ts";
import { EListedFileKind } from "../enums/index.ts";
import { cleanLine, readLines } from "./line.helper.ts";



/**
 * @description
 * The word that ends a list: the game reads nothing after a line that starts with it
 */
const EXIT = "EXIT";

/**
 * @description
 * How many characters of a line the game steps over to get to the path, for each first word in the order it tries them:
 * the word and the one character after it, and for a collision file the number that follows and its space as well
 */
const PATH_OFFSETS: ReadonlyArray<readonly [kind: TListedFileKind, offset: number]> = [
  [EListedFileKind.DICTIONARY, 11],
  [EListedFileKind.ARCHIVE, 4],
  [EListedFileKind.COLLISION, 10],
  [EListedFileKind.MODEL, 10],
  [EListedFileKind.CLUMP, 9],
  [EListedFileKind.DEFINITIONS, 4],
  [EListedFileKind.PLACEMENT, 4],
];

/**
 * @description
 * Read one of the game's two lists of files, data/default.dat or data/gta.dat, the way the game does:
 * line by line, each told apart by its first word. A line that starts with a # is skipped,
 * and so is one whose first word the game has no use for. A line that starts with EXIT ends the list.
 * The path of a line is what follows its first word, at the place the game takes it from, without the spaces that end it.
 * A line that names no file is left out.
 *
 * @param bytes - The bytes of the file
 * @returns The files the list names, in order
 */
export function parseFileList(bytes: Uint8Array): IFileList {
  const files: Array<IListedFile> = [];

  for (const line of readLines(bytes, MAX_LINE_LENGTH)) {
    const text = cleanLine(line.text);

    if (text.startsWith(EXIT)) {
      break;
    }

    const [kind, offset] = PATH_OFFSETS.find(([word]) => text.startsWith(word)) ?? [];
    const path = isNil(offset) ? "" : text.slice(offset).trimEnd();

    if (!isNil(kind) && path !== "") {
      files.push({ kind, path });
    }
  }

  return { files };
}
