import type { TNullable, TResult } from "@eoussama/core";

import type { IFileKind, IOpenedFile, ISavedFile } from "../types/file.type.ts";

import { tryCatch } from "@eoussama/core";
import { FILE_NAME_FALLBACK } from "../consts/file.const.ts";



/**
 * @description
 * How long the address of a downloaded file is kept after the download is asked for, in milliseconds,
 * which leaves the browser the time to start it
 */
const DOWNLOAD_GRACE = 10_000;

/**
 * @description
 * What a file name cannot hold on one system or another: the characters a path is written with, and the ones nothing shows
 */
// eslint-disable-next-line no-control-regex
const UNSAFE = /[<>:"/\\|?*\u0000-\u001F]+/g;

/**
 * @description
 * Check if an error only says that the user closed a picker without picking, which is no failure
 *
 * @param error - The error a picker threw
 * @returns True if the user gave up, false otherwise
 */
function isAbort(error: Error): boolean {
  return error.name === "AbortError";
}

/**
 * @description
 * Tell a picker of a kind of file. A picker goes by the last extension of a name alone, so it is told of that one.
 *
 * @param kind - The kind of file
 * @param name - What the picker that saves proposes to call the file, nothing unless given
 * @returns What the picker is told
 */
function toPickerOptions(kind: IFileKind, name?: string): IFilePickerOptions {
  const extension = kind.extension.slice(kind.extension.lastIndexOf("."));

  return { types: [{ description: kind.description, accept: { [kind.mime]: [extension] } }], suggestedName: name };
}

/**
 * @description
 * Read a file the browser handed over, as text
 *
 * @param file - The file
 * @param handle - What the browser gave to write back to it with, or null
 * @returns A promise that settles with the file, or rejects when it cannot be read
 */
async function readText(file: File, handle: TNullable<FileSystemFileHandle>): Promise<IOpenedFile> {
  return { name: file.name, text: await file.text(), modifiedAt: file.lastModified, handle };
}

/**
 * @description
 * Check if the browser can open a file and write back to it, with the File System Access API.
 * Where it cannot, a file is opened through a file input and saved as a download.
 *
 * @returns True if the browser has both pickers, false otherwise
 */
export function hasFilePickers(): boolean {
  return typeof window.showOpenFilePicker === "function" && typeof window.showSaveFilePicker === "function";
}

/**
 * @description
 * Make the name of a file out of what it is named after, such as a project.
 * What no file name can hold is replaced, and a name that leaves nothing is called Untitled.
 * The extension of the kind is added, unless the name ends with it already.
 *
 * @param name - What the file is named after
 * @param kind - The kind of file
 * @returns The name of the file, with its extension
 */
export function toFileName(name: string, kind: IFileKind): string {
  const stem = name.endsWith(kind.extension) ? name.slice(0, -kind.extension.length) : name;
  const safe = stem.replace(UNSAFE, "-").replace(/\s+/g, " ").trim().replace(/^\.+|\.+$/g, "");

  return `${safe === "" ? FILE_NAME_FALLBACK : safe}${kind.extension}`;
}

/**
 * @description
 * Ask the user for one file through a file input, which every browser has
 *
 * @param accept - The files the input offers, as a file input is told: extensions and kinds, with commas between them
 * @returns A promise that settles with the file, or with null if the user gave up
 */
export async function pickFile(accept: string): Promise<TNullable<File>> {
  return new Promise((resolve) => {
    const input = document.createElement("input");

    input.type = "file";
    input.accept = accept;
    input.addEventListener("change", () => resolve(input.files?.[0] ?? null), { once: true });
    input.addEventListener("cancel", () => resolve(null), { once: true });
    input.click();
  });
}

/**
 * @description
 * Ask the user for a file of a kind through a file input
 *
 * @param kind - The kind of file to ask for
 * @returns A promise that settles with the file, or with null if the user gave up
 */
async function pickWithInput(kind: IFileKind): Promise<TNullable<File>> {
  return pickFile(`${kind.extension},${kind.mime}`);
}

/**
 * @description
 * Ask the user for a file to open, and read it as text. Where the browser has the File System Access API the file comes
 * with what writes back to it. Elsewhere it is asked for through a file input, and comes alone.
 *
 * @param kind - The kind of file to ask for
 * @returns A promise that settles with the file, with null if the user gave up, or with the error that kept it from being read
 */
export async function openFile(kind: IFileKind): Promise<TResult<Error, TNullable<IOpenedFile>>> {
  const pick = hasFilePickers() ? window.showOpenFilePicker : undefined;

  const [error, opened] = await tryCatch<Error, TNullable<IOpenedFile>>(async () => {
    const [handle = null] = pick === undefined ? [] : await pick(toPickerOptions(kind));
    const file = handle === null ? await pickWithInput(kind) : await handle.getFile();

    return file === null ? null : readText(file, handle);
  });

  if (error !== null) {
    return isAbort(error) ? [null, null] : [error, null];
  }

  return [null, opened];
}

/**
 * @description
 * Read the file that was dropped on the window, as text. It has to be asked for while the drop is being told of:
 * afterward the browser has let go of what was dragged. Where the browser has the File System Access API
 * the file comes with what writes back to it.
 *
 * @param transfer - What was dragged, as the drop tells of it
 * @returns A promise that settles with the file, with null if no file was dropped, or with the error that kept it from being read
 */
export async function readDroppedFile(transfer: DataTransfer): Promise<TResult<Error, TNullable<IOpenedFile>>> {
  const item = [...transfer.items].find(candidate => candidate.kind === "file");
  const file = item?.getAsFile() ?? transfer.files[0] ?? null;
  const asked = item?.getAsFileSystemHandle?.();

  if (file === null) {
    return [null, null];
  }

  return tryCatch<Error, TNullable<IOpenedFile>>(async () => {
    // A browser that fails to give the way back to the file still gave the file.
    const [, found] = await tryCatch<Error, TNullable<FileSystemHandle>>(asked ?? Promise.resolve(null));
    const handle = found?.kind === "file" ? found as FileSystemFileHandle : null;

    return readText(file, handle);
  });
}

/**
 * @description
 * Read a file from what the browser gave of it, as text: one the installed editor was launched with, or one a project is tied to.
 * It comes with what writes back to it. What is no file, such as a folder, is nothing to read.
 *
 * @param handle - What the browser gave of the file
 * @returns A promise that settles with the file, with null if it is no file, or with the error that kept it from being read
 */
export async function readFile(handle: FileSystemHandle): Promise<TResult<Error, TNullable<IOpenedFile>>> {
  if (handle.kind !== "file") {
    return [null, null];
  }

  return tryCatch<Error, TNullable<IOpenedFile>>(async () => readText(await (handle as FileSystemFileHandle).getFile(), handle as FileSystemFileHandle));
}

/**
 * @description
 * Check if the editor may write to a file, and have the browser ask the user when it is not known: a browser forgets
 * from one visit to the next that it was allowed. It has to be called while the user is clicking or pressing something.
 *
 * @param handle - What writes back to the file
 * @returns A promise that settles with whether the file can be written to
 */
export async function canWriteFile(handle: FileSystemFileHandle): Promise<boolean> {
  const [error, state] = await tryCatch<Error, PermissionState>(async () => {
    const known = await handle.queryPermission?.({ mode: "readwrite" }) ?? "granted";

    return known === "prompt" ? await handle.requestPermission?.({ mode: "readwrite" }) ?? "granted" : known;
  });

  return error === null && state === "granted";
}

/**
 * @description
 * Hand a text, or bytes, to the user as a file the browser downloads, which every browser can do
 *
 * @param kind - The kind of file
 * @param name - What the file is called
 * @param content - What the file holds
 */
export function downloadFile(kind: IFileKind, name: string, content: BlobPart): void {
  const url = URL.createObjectURL(new Blob([content], { type: kind.mime }));
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_GRACE);
}

/**
 * @description
 * Save a text as a file. With what writes back to a file, it is written there and nothing is asked.
 * Without it, the user is asked where to save where the browser has the File System Access API,
 * and the file is downloaded elsewhere.
 *
 * @param kind - The kind of file
 * @param name - What the file is called, which is what a picker proposes and what a download is named
 * @param text - What the file holds
 * @param handle - What writes back to the file, or null to save somewhere new
 * @returns A promise that settles with the file as it was saved, with null if the user gave up, or with the error that kept it from being written
 */
export async function saveFile(kind: IFileKind, name: string, text: string, handle: TNullable<FileSystemFileHandle>): Promise<TResult<Error, TNullable<ISavedFile>>> {
  const pick = hasFilePickers() ? window.showSaveFilePicker : undefined;

  if (handle === null && pick === undefined) {
    const [error] = await tryCatch<Error, void>(() => downloadFile(kind, name, text));

    return error === null ? [null, { name, modifiedAt: Date.now(), handle: null }] : [error, null];
  }

  const [error, saved] = await tryCatch<Error, TNullable<ISavedFile>>(async () => {
    const target = handle ?? await pick?.(toPickerOptions(kind, name)) ?? null;

    if (target === null) {
      return null;
    }

    const writable = await target.createWritable();

    await writable.write(text);
    await writable.close();

    // When the file was written is told by the file, whose clock need not be the page's.
    const [, file] = await tryCatch<Error, File>(async () => target.getFile());

    return { name: target.name, modifiedAt: file?.lastModified ?? Date.now(), handle: target };
  });

  if (error !== null) {
    return isAbort(error) ? [null, null] : [error, null];
  }

  return [null, saved];
}
