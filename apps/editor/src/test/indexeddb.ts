import type { TNullable } from "@eoussama/core";

import { isObject } from "@eoussama/core";



/**
 * @description
 * What a store of the fake database holds: its records, by their key
 */
type TFakeStore = Map<IDBValidKey, unknown>;

/**
 * @description
 * A request of the fake database: what a real one tells of itself, as far as the editor listens
 */
class FakeRequest extends EventTarget {
  /**
   * @description
   * What the request came to, once it succeeded
   */
  result: unknown = undefined;

  /**
   * @description
   * Why the request failed, once it did
   */
  error: TNullable<Error> = null;

  /**
   * @description
   * What a database is given its stores in, while it is opened for the first time or at a later version
   */
  transaction: TNullable<EventTarget & { error: TNullable<Error> }> = null;
}

/**
 * @description
 * A stand-in for the browser's IndexedDB, which the test environment does not have. It keeps what it is given in memory,
 * and does what the editor counts on a real one to do: it answers later and never at once, hands back copies of what it keeps,
 * and writes all of a transaction or none of it. A test can make it refuse to open, never answer, or have no room left.
 */
export interface IFakeIndexedDb {

  /**
   * @description
   * What stands in for `indexedDB`
   */
  readonly factory: IDBFactory;

  /**
   * @description
   * What each database keeps, by its name: its stores by their names, each with its records by their keys
   */
  readonly databases: Map<string, Map<string, TFakeStore>>;

  /**
   * @description
   * The version each database was last opened at, by its name. A database opened at a later version is asked for its stores anew.
   */
  readonly versions: Map<string, number>;

  /**
   * @description
   * The error opening a database fails with, or null while it opens
   */
  refused: TNullable<Error>;

  /**
   * @description
   * Whether opening a database never answers, as a browser that is stuck does
   */
  silent: boolean;

  /**
   * @description
   * Whether there is no room left, so that whatever writes fails and its transaction keeps nothing
   */
  full: boolean;

  /**
   * @description
   * Whether there is not even room for a new database, which is then not given its stores
   */
  cramped: boolean;

  /**
   * @description
   * Whether there is no room left only once a transaction is to be kept: what writes is answered as if it had worked,
   * and the transaction then keeps nothing, as a browser does that finds out when it comes to the disk
   */
  late: boolean;

  /**
   * @description
   * Whether the browser keeps handles of files. One that does not throws as it is given a record that holds one.
   */
  handles: boolean;

  /**
   * @description
   * Whether another window holds a database that is to be opened at a later version, so that opening it says so and never answers
   */
  blocked: boolean;

  /**
   * @description
   * Clear everything that is kept, as a user does from the settings of the browser: what was open is closed, and is told so
   */
  readonly clear: () => void;

  /**
   * @description
   * How many transactions that wrote something were kept
   */
  writes: number;

  /**
   * @description
   * What a test has happen while the browser is writing, between the asking and the answer, or null for nothing
   */
  onWrite: TNullable<() => void>;
}

/**
 * @description
 * Copy a value the way the database does as it takes it and as it hands it back. A handle of a file is the one thing that is
 * not copied: a browser hands back one that is of the same file, which no copy of a stand-in would be.
 *
 * @param value - The value
 * @returns The copy
 */
function copy(value: unknown): unknown {
  const handle: unknown = isObject(value) ? value.handle : null;

  return isObject(value) && isObject(handle) ? { ...structuredClone({ ...value, handle: null }), handle } : structuredClone(value);
}

/**
 * @description
 * Create a stand-in for the browser's IndexedDB that keeps nothing yet
 *
 * @returns The stand-in, with what a test reads of it and makes it do
 */
export function createFakeIndexedDb(): IFakeIndexedDb {
  const keyPaths = new Map<TFakeStore, TNullable<string>>();
  const opened = new Set<EventTarget>();
  const fake: IFakeIndexedDb = {
    factory: { open } as unknown as IDBFactory,
    databases: new Map(),
    versions: new Map(),
    refused: null,
    silent: false,
    full: false,
    cramped: false,
    late: false,
    handles: true,
    blocked: false,
    clear: () => {
      fake.databases.clear();
      fake.versions.clear();
      Array.from(opened).forEach(database => database.dispatchEvent(new Event("close")));
      opened.clear();
    },
    writes: 0,
    onWrite: null,
  };

  /**
   * @description
   * Begin a transaction on one store: its requests are answered one after the other, each a moment after it is made,
   * and what they wrote is kept when the last one has been answered, or dropped when one of them failed
   *
   * @param store - The store the transaction is on
   * @returns The transaction
   */
  function transact(store: TFakeStore): EventTarget {
    const transaction: EventTarget & { error: TNullable<Error> } = Object.assign(new EventTarget(), { error: null });
    const staged = new Map(store);
    let waiting = 0;
    let wrote = false;
    let over = false;

    /**
     * @description
     * Keep what the transaction wrote, a moment later, once no request is waiting for its answer
     */
    const settle = (): void => {
      queueMicrotask(() => {
        if (over || waiting > 0) {
          return;
        }

        over = true;

        if (wrote && fake.late) {
          transaction.error = new DOMException("The quota has been exceeded.", "QuotaExceededError");
          transaction.dispatchEvent(new Event("abort"));

          return;
        }

        if (wrote) {
          store.clear();
          staged.forEach((value, key) => store.set(key, value));
          fake.writes++;
        }

        transaction.dispatchEvent(new Event("complete"));
      });
    };

    /**
     * @description
     * Make a request that is answered a moment later with what the work comes to, or fails with what it throws
     *
     * @param work - What the request does to the records of the transaction
     * @returns The request
     */
    const ask = (work: () => unknown): FakeRequest => {
      const request = new FakeRequest();

      waiting++;
      queueMicrotask(() => {
        waiting--;

        if (over) {
          return;
        }

        try {
          request.result = work();
          request.dispatchEvent(new Event("success"));
          settle();
        }
        catch (error) {
          over = true;
          request.error = error as Error;
          transaction.error = error as Error;
          request.dispatchEvent(new Event("error"));
          transaction.dispatchEvent(new Event("abort"));
        }
      });

      return request;
    };

    /**
     * @description
     * Write to the records of the transaction, unless there is no room left
     *
     * @param write - What to write
     * @returns What the writing comes to
     */
    const write = <T>(write: () => T): T => {
      if (fake.full) {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      }

      wrote = true;
      fake.onWrite?.();

      return write();
    };

    Object.assign(transaction, {
      abort: () => {
        if (over) {
          throw new DOMException("The transaction has finished.", "InvalidStateError");
        }

        over = true;
        transaction.dispatchEvent(new Event("abort"));
      },
      objectStore: () => ({
        // What is asked for is kept a moment later with or without it.
        transaction: { commit: () => {} },
        get: (key: IDBValidKey) => ask(() => copy(staged.get(key))),
        getAll: () => ask(() => [...staged.values()].map(copy)),
        getAllKeys: () => ask(() => [...staged.keys()]),
        count: (key?: IDBValidKey) => ask(() => key === undefined ? staged.size : Number(staged.has(key))),
        put: (value: unknown, given?: IDBValidKey) => ask(() => write(() => {
          // A store whose records hold their key reads it from the record, and any other takes the key it is given.
          const path = keyPaths.get(store) ?? null;
          const key = path === null ? given : (value as Record<string, IDBValidKey>)[path];

          if (key === undefined) {
            throw new DOMException("The record has no key.", "DataError");
          }

          if (!fake.handles && isObject(value) && isObject(value.handle)) {
            throw new DOMException("The handle could not be cloned.", "DataCloneError");
          }

          staged.set(key, copy(value));

          return key;
        })),
        delete: (key: IDBValidKey) => ask(() => write(() => void staged.delete(key))),
        clear: () => ask(() => write(() => staged.clear())),
      }),
    });

    settle();

    return transaction;
  }

  /**
   * @description
   * Open a database, which is created with nothing in it the first time. It asks to be given its stores then,
   * and whenever it is opened at a later version than it was before.
   *
   * @param name - What the database is called
   * @param version - The version to open it at
   * @returns The request, which is answered a moment later, fails, or is never answered, as the test has it
   */
  function open(name: string, version: number = 1): FakeRequest {
    const request = new FakeRequest();

    queueMicrotask(() => {
      if (fake.silent) {
        return;
      }

      if (fake.blocked) {
        request.dispatchEvent(new Event("blocked"));

        return;
      }

      if (version < (fake.versions.get(name) ?? 0)) {
        request.error = new DOMException("The requested version is less than the existing version.", "VersionError");
        request.dispatchEvent(new Event("error"));

        return;
      }

      if (fake.refused !== null) {
        request.error = fake.refused;
        request.dispatchEvent(new Event("error"));

        return;
      }

      const upgraded = (fake.versions.get(name) ?? 0) < version;
      const stores = fake.databases.get(name) ?? new Map<string, TFakeStore>();

      fake.databases.set(name, stores);
      fake.versions.set(name, Math.max(fake.versions.get(name) ?? 0, version));

      const database = Object.assign(new EventTarget(), {
        objectStoreNames: { contains: (store: string) => stores.has(store) },
        createObjectStore: (store: string, options?: { keyPath: string }) => {
          const records: TFakeStore = new Map();

          stores.set(store, records);
          keyPaths.set(records, options?.keyPath ?? null);
        },
        transaction: (store: string) => {
          if (!opened.has(database)) {
            throw new DOMException("The database is closed.", "InvalidStateError");
          }

          const records = stores.get(store);

          if (records === undefined) {
            throw new DOMException("The database has no such store.", "NotFoundError");
          }

          return transact(records);
        },
        close: () => void opened.delete(database),
      });

      opened.add(database);
      request.result = database;

      if (upgraded) {
        const transaction: NonNullable<FakeRequest["transaction"]> = Object.assign(new EventTarget(), { error: null });

        request.transaction = transaction;
        request.dispatchEvent(new Event("upgradeneeded"));

        // What gives a database its stores is a transaction too, and only that says why it kept nothing.
        if (fake.cramped) {
          opened.delete(database);
          fake.databases.delete(name);
          fake.versions.delete(name);
          transaction.error = new DOMException("The quota has been exceeded.", "QuotaExceededError");
          transaction.dispatchEvent(new Event("abort"));
          request.error = new DOMException("The transaction was aborted.", "AbortError");
          request.dispatchEvent(new Event("error"));

          return;
        }
      }

      request.dispatchEvent(new Event("success"));
    });

    return request;
  }

  return fake;
}
