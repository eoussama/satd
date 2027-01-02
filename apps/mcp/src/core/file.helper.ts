import { mkdir, readFile, writeFile } from "node:fs/promises";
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
 * Hold a path to the kinds of files a tool is for, so that it can be used for no others
 *
 * @param path - The path
 * @param kinds - What the names of those files end with
 * @returns The whole path
 * @throws {Error} When the file is of another kind, which the message says
 */
function toPathOf(path: string, kinds: ReadonlyArray<string>): string {
  if (!kinds.includes(extname(path).toLowerCase())) {
    throw new Error(`${path} is not a ${kinds.join(" or ")} file.`);
  }

  return toFullPath(path);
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
  const full = toPathOf(path, kinds);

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
 * Write a file of text, with its folder where there is none
 *
 * @param path - The path
 * @param text - What goes into it
 * @param kinds - What the names of the files end with that are written
 * @param isOver - Whether a file that is there is written over, or nothing where the tool cannot be asked to
 * @returns A promise that settles with the whole path, or rejects where the file cannot be written, or is there and is to stay
 */
export async function writeTextFile(path: string, text: string, kinds: ReadonlyArray<string>, isOver?: boolean): Promise<string> {
  const full = toPathOf(path, kinds);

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
