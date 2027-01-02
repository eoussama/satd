import type { TNullable, TResult } from "@eoussama/core";

import type { StorageError } from "../errors/storage.error.ts";
import type { IPictureRecord } from "../types/picture.type.ts";

import { isObject } from "@eoussama/core";
import { PICTURES_STORE } from "../consts/storage.const.ts";
import { deleteRecords, measureRecords, transact } from "./database.helper.ts";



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
 * Tell whether the browser keeps a picture for a project, without reading it. A browser that cannot be asked keeps none.
 *
 * @param id - The id of the project
 * @returns A promise that settles with whether it does
 */
export async function hasPicture(id: string): Promise<boolean> {
  const [, count] = await transact(PICTURES_STORE, "readonly", store => store.count(id));

  return count === 1;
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
  const [error] = await transact(PICTURES_STORE, "readwrite", (store) => {
    const request = store.put(picture, id);

    // A page that is reloaded right after takes back what the browser still waits with.
    store.transaction.commit();

    return request;
  });

  return error === null ? [null, null] : [error, null];
}

/**
 * @description
 * List the pictures the browser keeps, with how large each is, one read after the other
 *
 * @returns A promise that settles with the size of each picture in bytes, by the id of its project, or with the error
 */
export async function listPictures(): Promise<TResult<StorageError, ReadonlyMap<string, number>>> {
  return measureRecords(PICTURES_STORE, value => parsePictureRecord(value)?.bytes.length ?? 0);
}

/**
 * @description
 * Take the pictures of projects out of the browser. Deleting one it does not keep is no failure.
 *
 * @param ids - The ids of the projects
 * @returns A promise that settles once the pictures are gone, or with the error that says why they are not
 */
export async function deletePictures(ids: ReadonlyArray<string>): Promise<TResult<StorageError, null>> {
  return deleteRecords(PICTURES_STORE, ids);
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
