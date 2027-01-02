import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, resolve } from "node:path";
import process from "node:process";
import { parseSheet } from "@satd/dsl";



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
 * Read a file of text
 *
 * @param path - The path
 * @param kinds - What the names of the files end with that are read
 * @returns A promise that settles with the text
 */
export async function readTextFile(path: string, kinds: ReadonlyArray<string>): Promise<string> {
  return new TextDecoder().decode(await readBytes(path, kinds));
}

/**
 * @description
 * Write a screen to a .tds file, with its folder where there is none. A file that holds something else is not written over, whatever it is called.
 *
 * @param path - The path
 * @param text - The screen, as text
 * @returns A promise that settles with the whole path
 */
export async function writeScreenFile(path: string, text: string): Promise<string> {
  const full = toPathOf(path, [".tds"]);
  const old = await readFile(full, "utf8").catch(() => "");

  if (old.trim() !== "" && parseSheet(old).outline.rules.length + parseSheet(old).outline.palettes.length === 0) {
    throw new Error(`${full} is there already and holds no screen, so it stays as it is. Write to another file.`);
  }

  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, text.endsWith("\n") ? text : `${text}\n`);

  return full;
}

/**
 * @description
 * Write a file that is not there yet
 *
 * @param path - The path
 * @param text - What goes into it
 * @param kinds - What the names of the files end with that are written
 * @param isOver - Whether one that is there is written over
 * @returns A promise that settles with the whole path, or rejects where the file is there and is to stay
 */
export async function writeNewFile(path: string, text: string, kinds: ReadonlyArray<string>, isOver: boolean = false): Promise<string> {
  const full = toPathOf(path, kinds);

  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, text.endsWith("\n") ? text : `${text}\n`, { flag: isOver ? "w" : "wx" }).catch((error: NodeJS.ErrnoException) => {
    throw new Error(error.code === THERE ? `${full} is there already, so it stays as it is. Name another file${path.endsWith(".tds") ? "" : ", or say `over: true` where all of it was made by this tool"}.` : `${full} cannot be written: ${error.message}`, { cause: error });
  });

  return full;
}
