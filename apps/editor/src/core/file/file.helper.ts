import type { TNullable, TResult } from "@eoussama/core";

import type { IFileKind, IHandedFile, IOpenedFile, ISavedFile } from "../types/file.type.ts";

import { tryCatch } from "@eoussama/core";
import { FILE_NAME_FALLBACK } from "../consts/file.const.ts";
import { readText } from "./decode.helper.ts";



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
 * Tell the last extension of the names of the files of a kind, which is the one a picker goes by
 *
 * @param kind - The kind of file
 * @returns The extension, with its dot
 */
function toExtension(kind: IFileKind): string {
  return kind.extension.slice(kind.extension.lastIndexOf("."));
}

/**
 * @description
 * Tell what the names end with of the files that are opened as one of a kind
 *
 * @param kind - The kind of file
 * @returns The extensions, the one they are saved under the first
 */
function toExtensions(kind: IFileKind): ReadonlyArray<string> {
  return [toExtension(kind), ...kind.loose === undefined ? [] : [kind.loose]];
}

/**
 * @description
 * Tell a picker of a kind of file. A picker goes by the last extension of a name alone, so it is told of that one.
 * One that opens is told of the files that are opened in the same place too.
 *
 * @param kind - The kind of file
 * @param name - What the picker that saves proposes to call the file, nothing unless given
 * @returns What the picker is told
 */
function toPickerOptions(kind: IFileKind, name?: string): IFilePickerOptions {
  const others = name === undefined ? kind.also ?? [] : [];
  const accept: Record<string, Array<string>> = { [kind.mime]: [toExtension(kind)] };

  // Two kinds can be the same to a browser.
  others.forEach(other => accept[other.mime] = [...accept[other.mime] ?? [], ...toExtensions(other)]);

  return { types: [{ description: kind.description, accept }], suggestedName: name };
}

/**
 * @description
 * Tell a file input of a kind of file, and of the files that are opened in the same place too
 *
 * @param kind - The kind of file
 * @returns What the input is told
 */
function toAccept(kind: IFileKind): string {
  return [kind.extension, kind.mime, ...(kind.also ?? []).flatMap(toExtensions)].join(",");
}

/**
 * @description
 * Read a file the user handed over, as text
 *
 * @param handed - The file, with what the browser gave to write back to it with
 * @returns A promise that settles with the file, or with the error that kept it from being read
 */
export async function readHandedFile(handed: IHandedFile): Promise<TResult<Error, IOpenedFile>> {
  const { file, handle } = handed;

  return tryCatch<Error, IOpenedFile>(async () => ({ name: file.name, text: await readText(file), modifiedAt: file.lastModified, handle }));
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
 * Ask the user for files through a file input, which every browser has.
 * The input is part of the page for as long as the user picks, since nothing else holds on to it: Safari throws away
 * an input that is in no page while its dialog is still open, and what is picked then never arrives.
 *
 * @param accept - The files the input offers, as a file input is told: extensions and kinds, with commas between them
 * @param multiple - Whether several can be picked, and one alone unless given
 * @param isFolder - Whether a folder is picked, with every file in it, and files unless given. Not every browser can.
 * @returns A promise that settles with the files, none if the user gave up
 */
export async function pickFiles(accept: string, multiple: boolean = false, isFolder: boolean = false): Promise<Array<File>> {
  return new Promise((resolve) => {
    const input = document.createElement("input");

    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.webkitdirectory = isFolder;
    input.hidden = true;

    /**
     * @description
     * Take the input out of the page again, and hand over what was picked
     *
     * @param files - The files, none if the user gave up
     */
    const settle = (files: Array<File>): void => {
      input.remove();
      resolve(files);
    };

    input.addEventListener("change", () => settle(Array.from(input.files ?? [])), { once: true });
    input.addEventListener("cancel", () => settle([]), { once: true });
    document.body.append(input);
    input.click();
  });
}

/**
 * @description
 * Ask the user for one file through a file input
 *
 * @param accept - The files the input offers, as a file input is told
 * @returns A promise that settles with the file, or with null if the user gave up
 */
export async function pickFile(accept: string): Promise<TNullable<File>> {
  const [file = null] = await pickFiles(accept);

  return file;
}

/**
 * @description
 * Ask the user for files of a kind to open. Where the browser has the File System Access API each comes
 * with what writes back to it. Elsewhere they are asked for through a file input, and come alone.
 *
 * @param kind - The kind of file to ask for
 * @param multiple - Whether several can be picked, and one alone unless given
 * @returns A promise that settles with the files, none if the user gave up, or with the error that kept them from being had
 */
export async function askForFiles(kind: IFileKind, multiple: boolean = false): Promise<TResult<Error, ReadonlyArray<IHandedFile>>> {
  const pick = hasFilePickers() ? window.showOpenFilePicker : undefined;

  if (pick === undefined) {
    return [null, (await pickFiles(toAccept(kind), multiple)).map(file => ({ file, handle: null }))];
  }

  const [error, picked] = await tryCatch<Error, Array<IHandedFile>>(async () => {
    const handles = await pick({ ...toPickerOptions(kind), ...(multiple ? { multiple } : {}) });

    return Promise.all(handles.map(async handle => ({ file: await handle.getFile(), handle })));
  });

  if (error !== null) {
    return isAbort(error) ? [null, []] : [error, null];
  }

  return [null, picked];
}

/**
 * @description
 * Ask the user for a file to open, and read it as text
 *
 * @param kind - The kind of file to ask for
 * @returns A promise that settles with the file, with null if the user gave up, or with the error that kept it from being read
 */
export async function openFile(kind: IFileKind): Promise<TResult<Error, TNullable<IOpenedFile>>> {
  const [error, files] = await askForFiles(kind);

  if (error !== null) {
    return [error, null];
  }

  const [handed] = files;

  return handed === undefined ? [null, null] : readHandedFile(handed);
}

/**
 * @description
 * Take the files that were dropped on the window, without the folders. It has to be called while the drop is being told of:
 * afterward the browser has let go of what was dragged. Where the browser has the File System Access API
 * each file comes with what writes back to it.
 *
 * @param transfer - What was dropped, as the drop tells of it
 * @returns A promise that settles with the files
 */
export async function takeDroppedFiles(transfer: DataTransfer): Promise<ReadonlyArray<IHandedFile>> {
  const items = Array.from(transfer.items).filter(item => item.kind === "file");

  // A browser that tells of no items has only the files themselves to give.
  if (items.length === 0) {
    return Array.from(transfer.files, file => ({ file, handle: null }));
  }

  const dropped = items
    .filter(item => item.webkitGetAsEntry?.()?.isDirectory !== true)
    .map(item => [item.getAsFile(), item.getAsFileSystemHandle?.()] as const);

  const files = await Promise.all(dropped.map(async ([file, asked]): Promise<ReadonlyArray<IHandedFile>> => {
    // A browser that fails to give the way back to the file still gave the file.
    const [, found] = await tryCatch<Error, TNullable<FileSystemHandle>>(asked ?? Promise.resolve(null));

    return file === null ? [] : [{ file, handle: found?.kind === "file" ? found as FileSystemFileHandle : null }];
  }));

  return files.flat();
}

/**
 * @description
 * Take a file from what the browser gave of it: one the installed editor was launched with, or one a project is tied to.
 * It comes with what writes back to it. What is no file, such as a folder, is nothing to take.
 *
 * @param handle - What the browser gave of the file
 * @returns A promise that settles with the file, with null if it is no file, or with the error that kept it from being had
 */
export async function takeFile(handle: FileSystemHandle): Promise<TResult<Error, TNullable<IHandedFile>>> {
  if (handle.kind !== "file") {
    return [null, null];
  }

  return tryCatch<Error, TNullable<IHandedFile>>(async () => ({ file: await (handle as FileSystemFileHandle).getFile(), handle: handle as FileSystemFileHandle }));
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
