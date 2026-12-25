import type { TNullable, TResult } from "@eoussama/core";

import type { StorageError } from "../errors/storage.error.ts";
import type { IPictureRecord } from "../types/picture.type.ts";

import { isObject } from "@eoussama/core";
import { PICTURES_STORE } from "../consts/storage.const.ts";
import { transact } from "./database.helper.ts";



/**
 * @description
 * Read the picture of a project from what the browser kept, which is not trusted: it has to be the name, the kind
 * and the bytes of a file
 *
 * @param value - What the browser kept
 * @returns The picture, or null if what was kept is not one
 */
export function parsePictureRecord(value: unknown): TNullable<IPictureRecord> {
  if (!isObject(value) || typeof value.name !== "string" || typeof value.type !== "string" || !(value.bytes instanceof Uint8Array)) {
    return null;
  }

  return { name: value.name, type: value.type, bytes: new Uint8Array(value.bytes) };
}

/**
 * @description
 * Read the picture the browser keeps for a project
 *
 * @param id - The id of the project
 * @returns A promise that settles with the picture, with null if the browser keeps none for the project, or with the error
 */
export async function readPicture(id: string): Promise<TResult<StorageError, TNullable<IPictureRecord>>> {
  const [error, kept] = await transact<unknown>(PICTURES_STORE, "readonly", store => store.get(id));

  return error === null ? [null, parsePictureRecord(kept)] : [error, null];
}

/**
 * @description
 * Keep the picture of a project in the browser, in place of the one it kept for it
 *
 * @param id - The id of the project
 * @param picture - The picture
 * @returns A promise that settles once the picture is kept, or with the error that says why it is not
 */
export async function writePicture(id: string, picture: IPictureRecord): Promise<TResult<StorageError, null>> {
  const [error] = await transact(PICTURES_STORE, "readwrite", store => store.put(picture, id));

  return error === null ? [null, null] : [error, null];
}

/**
 * @description
 * Take the picture of a project out of the browser. Deleting one it does not keep is no failure.
 *
 * @param id - The id of the project
 * @returns A promise that settles once the picture is gone, or with the error that says why it is not
 */
export async function deletePicture(id: string): Promise<TResult<StorageError, null>> {
  const [error] = await transact(PICTURES_STORE, "readwrite", store => store.delete(id));

  return error === null ? [null, null] : [error, null];
}
