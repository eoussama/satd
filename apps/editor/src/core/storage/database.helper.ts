import type { TNullable, TResult } from "@eoussama/core";

import { deferred, toError, tryCatch, tryCatchSync, wait, withTimeout } from "@eoussama/core";
import { t } from "@satd/language";
import { DATABASE_NAME, DATABASE_STORES, DATABASE_TIMEOUT, DATABASE_VERSION } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { StorageError, toStorageError } from "../errors/storage.error.ts";



/**
 * @description
 * The database, once it was asked for: it is opened once, and every reading and writing goes through the one opening.
 * It is forgotten when it fails to open or is closed, so that the next asking opens it anew.
 */
let connection: TNullable<Promise<IDBDatabase>> = null;

/**
 * @description
 * The database that is open, or null while none is
 */
let opened: TNullable<IDBDatabase> = null;

/**
 * @description
 * The transactions that are under way
 */
const running = new Set<IDBTransaction>();

/**
 * @description
 * Whether the page was put away, with nothing more to be asked of the database
 */
let isStopped = false;

/**
 * @description
 * What is told that the browser closed the database by itself, or null while nothing listens
 */
let onTaken: TNullable<() => void> = null;

/**
 * @description
 * What a browser calls the error of a database that is asked for at an older version than it has
 */
const OUTDATED = "VersionError";

/**
 * @description
 * What a browser calls the error of a database that is asked for while it is still clearing it away. Firefox gives the one or the other,
 * by how far it is with that, and the second for a database it cannot open at all too.
 */
const CLEARING: ReadonlySet<string> = new Set(["AbortError", "UnknownError"]);

/**
 * @description
 * What a browser calls the error of a transaction that is begun with a database it has closed without a word. Firefox gives it as well
 * for the first one that writes after another found no room, and takes the next.
 */
const CLOSED = "InvalidStateError";

/**
 * @description
 * How many times a database that is being cleared away is asked for before it counts as one that does not open
 */
const ATTEMPTS = 5;

/**
 * @description
 * How long to wait before a database that is being cleared away is asked for again, in milliseconds
 */
const PAUSE = 100;

/**
 * @description
 * How often a database that has not answered yet is asked whether it is still open, in milliseconds
 */
const PATIENCE = 500;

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
 * Wait for a database to be closed while it is still to answer. Firefox never answers what it was asked just as it clears the database: neither that it is done
 * nor that it failed. It tells of the closing at most times, and at others only refuses what is begun then.
 *
 * @param database - The database
 * @param name - A store of it
 * @returns What rejects once it is closed, and ends the waiting
 */
function waitForClosing(database: IDBDatabase, name: string): readonly [closed: Promise<never>, stop: () => void] {
  const { promise, reject } = deferred<never>();
  const onClose = (): void => reject(new DOMException(t("storage.theBrowserClosedTheDatabase"), CLOSED));
  const timer = setInterval(() => {
    const [error, probe] = tryCatchSync<Error, IDBTransaction>(() => database.transaction(name, "readonly"));

    if (error === null) {
      probe.abort();
    }
    else {
      reject(error);
    }
  }, PATIENCE);

  database.addEventListener("close", onClose);

  return [promise, () => {
    clearInterval(timer);
    database.removeEventListener("close", onClose);
  }];
}

/**
 * @description
 * Open the database, and give it the stores it lacks: all of them the first time, and the ones a newer version adds
 * when a browser kept the database of an older one. What the stores it had hold stays as it was.
 * A browser without a database, one that refuses to open it and one that does not answer in time all reject.
 * So does one whose database a newer version of the editor has changed since, and one in which a window of an older version
 * does not let go of the database, which each say so.
 * One that the browser is just clearing away is asked for again a moment later, when it is a new one.
 * One that finds no room for its stores says so: a browser tells only what made it give up giving them, and that is where the reason is.
 *
 * @param attempts - How many times to ask for it at the most
 * @returns A promise that settles with the open database
 */
async function connect(attempts: number = ATTEMPTS): Promise<IDBDatabase> {
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
  let failed: TNullable<Error> = null;

  request.addEventListener("upgradeneeded", () => {
    const { transaction } = request;

    transaction?.addEventListener("abort", () => {
      failed = transaction.error;
    });

    for (const [store, key] of DATABASE_STORES) {
      if (!request.result.objectStoreNames.contains(store)) {
        request.result.createObjectStore(store, key === null ? undefined : { keyPath: key });
      }
    }
  });

  let isBlocked = false;

  request.addEventListener("blocked", () => {
    isBlocked = true;
  });

  const [error, database] = await tryCatch<Error, IDBDatabase>(async () => withTimeout(settle(request), DATABASE_TIMEOUT));

  if (error !== null) {
    const reason = failed ?? error;

    if (CLEARING.has(reason.name) && attempts > 1) {
      await wait(PAUSE);

      return connect(attempts - 1);
    }

    // One that opens after all is not waited for anymore, and would keep other windows from it.
    request.addEventListener("success", () => request.result.close());

    throw isBlocked ? new StorageError(EStorageFailure.BLOCKED) : reason.name === OUTDATED ? new StorageError(EStorageFailure.OUTDATED) : reason;
  }

  // A newer build in another tab asks for the database to be let go of, and a browser closes it by itself as its data is cleared.
  database.addEventListener("versionchange", closeDatabase);
  database.addEventListener("close", () => {
    closeDatabase();
    onTaken?.();
  });
  opened = database;

  return database;
}

/**
 * @description
 * Listen for the browser closing the database by itself, which it does as the user clears what it keeps
 *
 * @param listener - Told of it
 * @returns Stops the listening
 */
export function watchDatabase(listener: () => void): () => void {
  onTaken = listener;

  return () => {
    onTaken = null;
  };
}

/**
 * @description
 * Let go of the database, if it is open. The next reading or writing opens it anew.
 */
export function closeDatabase(): void {
  const open = connection;

  connection = null;
  opened = null;
  void open?.then(database => database.close(), () => {});
}

/**
 * @description
 * Give up on what is under way, and begin nothing more, as the browser puts the page away for the back button. Safari stops such a page in the middle
 * of what it does, and what it was writing would keep the database from every other page until the browser forgets this one: the editor would load for as long.
 * A page that is gone back to is opened anew.
 */
export function stopDatabase(): void {
  isStopped = true;
  // One that is being kept by now ends by itself, and no longer lets go.
  running.forEach(transaction => tryCatchSync(() => transaction.abort()));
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
 * A database that no longer lets one begin, or that is closed before it answered, is opened anew, once, and asked for the same again.
 *
 * @param name - The store to do it to
 * @param mode - Whether the store is only read from, or written to
 * @param work - Asks the store for the one thing, and gives the request whose answer is wanted
 * @param isAgain - Whether it is asked for again, which it is not unless given
 * @returns A promise that settles with what the store answered, or with the error that says why it did not
 */
export async function transact<T>(name: string, mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>, isAgain: boolean = false): Promise<TResult<StorageError, T>> {
  const [unavailable, database] = await openDatabase();

  if (unavailable !== null || isStopped) {
    return [unavailable ?? new StorageError(EStorageFailure.UNAVAILABLE), null];
  }

  const [closed, stop] = waitForClosing(database, name);
  const [error, result] = await tryCatch<Error, T>(async () => {
    const transaction = database.transaction(name, mode);

    running.add(transaction);

    try {
      const [answer] = await Promise.race([Promise.all([settle(work(transaction.objectStore(name))), finish(transaction)]), closed]);

      return answer;
    }
    finally {
      running.delete(transaction);
    }
  });

  stop();

  if (error === null) {
    return [null, result];
  }

  if (error.name !== CLOSED || isAgain) {
    return [toStorageError(error), null];
  }

  // Whoever found out first has let go of it already, and told of it.
  if (opened === database) {
    closeDatabase();
    onTaken?.();
  }

  return transact(name, mode, work, true);
}

/**
 * @description
 * Measure each record of a store. They are read one after the other, and none is held on to:
 * the records of a store can be more together than a page should hold.
 *
 * @param name - The store
 * @param measure - Tells how many bytes a record takes
 * @returns A promise that settles with the size of each record, by its key, or with the error that says why the store cannot be read
 */
export async function measureRecords(name: string, measure: (value: unknown) => number): Promise<TResult<StorageError, ReadonlyMap<string, number>>> {
  const sizes = new Map<string, number>();
  const [error, keys] = await transact(name, "readonly", store => store.getAllKeys());

  if (error !== null) {
    return [error, null];
  }

  for (const key of keys.filter(key => typeof key === "string")) {
    const [unread, value] = await transact<unknown>(name, "readonly", store => store.get(key));

    if (unread !== null) {
      return [unread, null];
    }

    sizes.set(key, measure(value));
  }

  return [null, sizes];
}

/**
 * @description
 * Take records out of a store, all of them or none. Taking out one that is not there is no failure.
 *
 * @param name - The store
 * @param keys - The keys of the records
 * @returns A promise that settles once they are gone, or with the error that says why they are not
 */
export async function deleteRecords(name: string, keys: ReadonlyArray<string>): Promise<TResult<StorageError, null>> {
  if (keys.length === 0) {
    return [null, null];
  }

  const [error] = await transact<number>(name, "readwrite", (store) => {
    keys.forEach(key => store.delete(key));

    return store.count();
  });

  return error === null ? [null, null] : [error, null];
}
