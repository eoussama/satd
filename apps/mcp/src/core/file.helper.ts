import type { TNullable } from "@eoussama/core";

import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, resolve } from "node:path";
import process from "node:process";
import { decodeFile } from "@satd/plain";



/**
 * @description
 * What the system calls a file that is not there
 */
const NOT_THERE = "ENOENT";

/**
 * @description
 * What it says of a file that is there and was not to be
 */
const THERE = "EEXIST";

/**
 * @description
 * Tell where a file is that is named from the folder the server was started in, which is the one of the person's project in most AI apps
 *
 * @param path - The path
 * @returns The whole path
 */
export function toFullPath(path: string): string {
  return isAbsolute(path) ? path : resolve(process.cwd(), path);
}

/**
 * @description
 * Hold a path to the kinds of files a tool is for, so that it can be used for no others. A link is held to what it leads to:
 * a project can have come from anybody, and a link in it can be called what it is not.
 *
 * @param path - The path
 * @param kinds - What the names of those files end with
 * @returns A promise that settles with the whole path, or rejects when the file is of another kind
 */
async function toPathOf(path: string, kinds: ReadonlyArray<string>): Promise<string> {
  const full = toFullPath(path);
  const isOfKind = (one: string): boolean => kinds.includes(extname(one).toLowerCase());

  if (!isOfKind(full)) {
    throw new Error(`${path} is not a ${kinds.join(" or ")} file.`);
  }

  const isLink = await lstat(full).then(found => found.isSymbolicLink(), () => false);

  if (isLink && !isOfKind(await realpath(full).catch(() => ""))) {
    throw new Error(`${full} is a link to something else than a ${kinds.join(" or ")} file, so it is left alone.`);
  }

  return full;
}

/**
 * @description
 * Read a file, and say what is wrong in words that help where it cannot be
 *
 * @param path - The path
 * @param kinds - What the names of the files end with that are read
 * @returns A promise that settles with the bytes
 */
export async function readBytes(path: string, kinds: ReadonlyArray<string>): Promise<Uint8Array> {
  const full = await toPathOf(path, kinds);

  return readFile(full).catch((error: NodeJS.ErrnoException) => {
    throw new Error(error.code === NOT_THERE ? `There is no file at ${full}.` : `${full} cannot be read: ${error.message}`, { cause: error });
  });
}

/**
 * @description
 * Read a file of text, whatever it was saved as
 *
 * @param path - The path
 * @param kinds - What the names of the files end with that are read
 * @returns A promise that settles with the text
 */
export async function readTextFile(path: string, kinds: ReadonlyArray<string>): Promise<string> {
  return decodeFile(await readBytes(path, kinds));
}

/**
 * @description
 * Read a file of text where there is one
 *
 * @param path - The path
 * @param kinds - What the names of the files end with that are read
 * @returns A promise that settles with the text, or with null where there is no file. It rejects where there is one that cannot be read.
 */
export async function findTextFile(path: string, kinds: ReadonlyArray<string>): Promise<TNullable<string>> {
  return readTextFile(path, kinds).catch((error: Error) => {
    if ((error.cause as NodeJS.ErrnoException | undefined)?.code === NOT_THERE) {
      return null;
    }

    throw error;
  });
}

/**
 * @description
 * Write a file of text, with its folder where there is none
 *
 * @param path - The path
 * @param text - What goes into it
 * @param kinds - What the names of the files end with that are written
 * @param isOver - Whether a file that is there is written over, or nothing where the tool cannot be asked to
 * @returns A promise that settles with the whole path, or rejects where the file cannot be written, or is there and is to stay
 */
export async function writeTextFile(path: string, text: string, kinds: ReadonlyArray<string>, isOver?: boolean): Promise<string> {
  const full = await toPathOf(path, kinds);

  try {
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, text.endsWith("\n") ? text : `${text}\n`, { flag: isOver === true ? "w" : "wx" });
  }
  catch (error) {
    const { code, message } = error as NodeJS.ErrnoException;

    throw new Error(code === THERE && isOver !== true ? `${full} is there already, so it stays as it is. Name another file${isOver === undefined ? "" : ", or say `over: true` where all of it was made by this tool"}.` : `${full} cannot be written: ${message}`, { cause: error });
  }

  return full;
}
