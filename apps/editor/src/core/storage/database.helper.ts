import type { TNullable, TResult } from "@eoussama/core";

import type { StorageError } from "../errors/storage.error.ts";

import { toError, tryCatch, withTimeout } from "@eoussama/core";
import { DATABASE_NAME, DATABASE_STORES, DATABASE_TIMEOUT, DATABASE_VERSION } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { toStorageError } from "../errors/storage.error.ts";



/**
 * @description
 * The database, once it was asked for: it is opened once, and every reading and writing goes through the one opening.
 * It is forgotten when it fails to open or is closed, so that the next asking opens it anew.
 */
let connection: TNullable<Promise<IDBDatabase>> = null;

/**
 * @description
 * Wait for a request of the database to be answered
 *
 * @param request - The request
 * @returns A promise that settles with what the request came to, or rejects with why it failed
 */
async function settle<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result), { once: true });
    request.addEventListener("error", () => reject(toError(request.error ?? "")), { once: true });
  });
}

/**
 * @description
 * Wait for a transaction to be kept. Until it is, nothing it wrote can be counted on:
 * a browser that runs out of room says so only now, and keeps none of it.
 *
 * @param transaction - The transaction
 * @returns A promise that settles once all of the transaction is kept, or rejects with why none of it is
 */
async function finish(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.addEventListener("complete", () => resolve(), { once: true });
    transaction.addEventListener("abort", () => reject(toError(transaction.error ?? "")), { once: true });
  });
}

/**
 * @description
 * Open the database, and give it the stores it lacks: all of them the first time, and the ones a newer version adds
 * when a browser kept the database of an older one. What the stores it had hold stays as it was.
 * A browser without a database, one that refuses to open it and one that does not answer in time all reject.
 *
 * @returns A promise that settles with the open database
 */
async function connect(): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

  request.addEventListener("upgradeneeded", () => {
    for (const [store, key] of DATABASE_STORES) {
      if (!request.result.objectStoreNames.contains(store)) {
        request.result.createObjectStore(store, key === null ? undefined : { keyPath: key });
      }
    }
  });

  const database = await withTimeout(settle(request), DATABASE_TIMEOUT);

  // A newer build in another tab asks for the database to be let go of, and a browser may close it by itself.
  database.addEventListener("versionchange", closeDatabase);
  database.addEventListener("close", closeDatabase);

  return database;
}

/**
 * @description
 * Let go of the database, if it is open. The next reading or writing opens it anew.
 */
export function closeDatabase(): void {
  const open = connection;

  connection = null;
  void open?.then(database => database.close(), () => {});
}

/**
 * @description
 * Open the database the editor keeps things in, or hand back the one that is open already
 *
 * @returns A promise that settles with the database, or with the error that says the browser keeps nothing
 */
export async function openDatabase(): Promise<TResult<StorageError, IDBDatabase>> {
  connection ??= connect();

  const [error, database] = await tryCatch<Error, IDBDatabase>(connection);

  if (error !== null) {
    connection = null;

    return [toStorageError(error, EStorageFailure.UNAVAILABLE), null];
  }

  return [null, database];
}

/**
 * @description
 * Do one thing to a store of the database, in a transaction of its own, and wait for the transaction to be kept:
 * what it wrote is then all there, and when it fails none of it is.
 * The one thing may ask the store for more than it answers with: every request it makes is of the one transaction,
 * so several records are written together or not at all.
 *
 * @param name - The store to do it to
 * @param mode - Whether the store is only read from, or written to
 * @param work - Asks the store for the one thing, and gives the request whose answer is wanted
 * @returns A promise that settles with what the store answered, or with the error that says why it did not
 */
export async function transact<T>(name: string, mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<TResult<StorageError, T>> {
  const [unavailable, database] = await openDatabase();

  if (unavailable !== null) {
    return [unavailable, null];
  }

  const [error, result] = await tryCatch<Error, T>(async () => {
    const transaction = database.transaction(name, mode);
    const [answer] = await Promise.all([settle(work(transaction.objectStore(name))), finish(transaction)]);

    return answer;
  });

  return error === null ? [null, result] : [toStorageError(error), null];
}
