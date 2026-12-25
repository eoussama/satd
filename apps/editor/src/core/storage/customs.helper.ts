import type { TNullable, TResult } from "@eoussama/core";

import type { StorageError } from "../errors/storage.error.ts";

import { hashBytes } from "@satd/game";
import { CUSTOMS_STORE } from "../consts/storage.const.ts";
import { transact } from "./database.helper.ts";



/**
 * @description
 * Read a file of a custom model the browser keeps. What comes back is not trusted: a file that is no longer
 * the one its hash tells of is taken for one the browser does not have.
 *
 * @param hash - The hash of its bytes
 * @returns A promise that settles with its bytes, with null if the browser does not have it, or with the error
 */
export async function readCustomFile(hash: string): Promise<TResult<StorageError, TNullable<Uint8Array>>> {
  const [error, kept] = await transact<unknown>(CUSTOMS_STORE, "readonly", store => store.get(hash));

  if (error !== null) {
    return [error, null];
  }

  return [null, kept instanceof Uint8Array && hashBytes(kept) === hash ? kept : null];
}

/**
 * @description
 * Keep files of custom models in the browser, all of them or none
 *
 * @param files - The bytes of each file, by their hash
 * @returns A promise that settles once the files are kept, or with the error that says why they are not
 */
export async function writeCustomFiles(files: ReadonlyMap<string, Uint8Array>): Promise<TResult<StorageError, null>> {
  const [error] = await transact(CUSTOMS_STORE, "readwrite", (store) => {
    const requests = Array.from(files, ([hash, bytes]) => store.put(bytes, hash));

    return requests.at(-1) ?? store.get("");
  });

  return error === null ? [null, null] : [error, null];
}
