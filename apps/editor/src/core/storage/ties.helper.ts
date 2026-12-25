import type { TNullable, TResult } from "@eoussama/core";

import type { StorageError } from "../errors/storage.error.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { isObject } from "@eoussama/core";
import { TIES_STORE } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { deleteRecords, transact } from "./database.helper.ts";



/**
 * @description
 * Read what ties a project to its file from what the browser kept, which is not trusted: each of its fields has to be of its type.
 * What the browser gave to write back to the file with is only taken when it is that of a file.
 *
 * @param value - What the browser kept
 * @returns What ties the project to its file, or null if what was kept does not
 */
export function parseFileTie(value: unknown): TNullable<IFileTie> {
  if (!isObject(value)) {
    return null;
  }

  const { name, handle, modifiedAt, text, content } = value;

  return typeof name === "string" && typeof modifiedAt === "number" && Number.isFinite(modifiedAt) && typeof text === "string" && typeof content === "string"
    ? { name, handle: isObject(handle) && handle.kind === "file" ? handle as unknown as FileSystemFileHandle : null, modifiedAt, text, content }
    : null;
}

/**
 * @description
 * Read what ties a project to its file
 *
 * @param id - The id of the project
 * @returns A promise that settles with what does, with null if the project is tied to none, or with the error
 */
export async function readTie(id: string): Promise<TResult<StorageError, TNullable<IFileTie>>> {
  const [error, kept] = await transact<unknown>(TIES_STORE, "readonly", store => store.get(id));

  return error === null ? [null, parseFileTie(kept)] : [error, null];
}

/**
 * @description
 * List what ties each project to its file
 *
 * @returns A promise that settles with what does, by the id of the project, or with the error
 */
export async function listTies(): Promise<TResult<StorageError, ReadonlyMap<string, IFileTie>>> {
  const [error, kept] = await transact<Array<unknown>>(TIES_STORE, "readonly", store => store.getAll());

  if (error !== null) {
    return [error, null];
  }

  return [null, new Map(kept.flatMap((value) => {
    const tie = parseFileTie(value);

    return tie !== null && isObject(value) && typeof value.id === "string" ? [[value.id, tie] as const] : [];
  }))];
}

/**
 * @description
 * Tie a project to a file in the browser, in place of the one it was tied to.
 * A browser that does not keep the way back to a file keeps the rest: the file is still known by what it held.
 *
 * @param id - The id of the project
 * @param tie - What ties it to the file
 * @returns A promise that settles once it is kept, or with the error that says why it is not
 */
export async function writeTie(id: string, tie: IFileTie): Promise<TResult<StorageError, null>> {
  const [error] = await transact(TIES_STORE, "readwrite", store => store.put({ ...tie, id }, id));

  if (error === null) {
    return [null, null];
  }

  return tie.handle !== null && error.failure === EStorageFailure.FAILED ? writeTie(id, { ...tie, handle: null }) : [error, null];
}

/**
 * @description
 * Take what ties a project to its file out of the browser. The file stays as it is, and a project tied to none is no failure.
 *
 * @param id - The id of the project
 * @returns A promise that settles once it is gone, or with the error that says why it is not
 */
export async function deleteTie(id: string): Promise<TResult<StorageError, null>> {
  const [error] = await transact(TIES_STORE, "readwrite", store => store.delete(id));

  return error === null ? [null, null] : [error, null];
}

/**
 * @description
 * Take what ties several projects to their files out of the browser
 *
 * @param ids - The ids of the projects
 * @returns A promise that settles once it is gone, or with the error that says why it is not
 */
export async function deleteTies(ids: ReadonlyArray<string>): Promise<TResult<StorageError, null>> {
  return deleteRecords(TIES_STORE, ids);
}
