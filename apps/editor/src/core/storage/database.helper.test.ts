import type { IFakeIndexedDb } from "../../test/indexeddb.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { DATABASE_NAME, DATABASE_TIMEOUT, GAME_STORE, PICTURES_STORE, PROJECTS_STORE } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { closeDatabase, deleteRecords, measureRecords, openDatabase, transact, watchDatabase } from "./database.helper.ts";



let fake: IFakeIndexedDb;

describe("the database of the editor", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe("opening", () => {
    it("should open the database, and give it its stores the first time", async () => {
      const [error, database] = await openDatabase();

      expect(error).toBeNull();
      expect(database?.objectStoreNames.contains(PROJECTS_STORE)).toBe(true);
      expect(database?.objectStoreNames.contains(GAME_STORE)).toBe(true);
      expect(database?.objectStoreNames.contains(PICTURES_STORE)).toBe(true);
      expect([...fake.databases.keys()]).toEqual([DATABASE_NAME]);
    });

    it("should give a database an older version of the editor made the stores it lacks, and keep what it holds", async () => {
      fake.databases.set(DATABASE_NAME, new Map([[PROJECTS_STORE, new Map([["a", { id: "a", name: "Speedometer" }]])]]));
      fake.versions.set(DATABASE_NAME, 1);

      const [, database] = await openDatabase();

      expect(database?.objectStoreNames.contains(GAME_STORE)).toBe(true);
      expect(database?.objectStoreNames.contains(PICTURES_STORE)).toBe(true);
      expect(await transact(PROJECTS_STORE, "readonly", store => store.get("a"))).toEqual([null, { id: "a", name: "Speedometer" }]);
    });

    it("should hand back the database that is open, and open it once", async () => {
      const open = vi.spyOn(fake.factory, "open");
      const [[, first], [, second]] = await Promise.all([openDatabase(), openDatabase()]);

      expect(first).toBe(second);
      expect((await openDatabase())[1]).toBe(first);
      expect(open).toHaveBeenCalledOnce();
    });

    it("should keep what the database holds from one opening to the next", async () => {
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "Speedometer" }));
      closeDatabase();

      expect(await transact(PROJECTS_STORE, "readonly", store => store.get("a"))).toEqual([null, { id: "a", name: "Speedometer" }]);
    });

    it("should say that there is no room when the database cannot be given its stores for it, and open it once there is", async () => {
      fake.cramped = true;

      expect((await openDatabase())[0]?.failure).toBe(EStorageFailure.FULL);

      fake.cramped = false;

      expect((await openDatabase())[0]).toBeNull();
    });

    it("should say the browser keeps nothing when it has no database at all", async () => {
      vi.stubGlobal("indexedDB", undefined);

      const [error, database] = await openDatabase();

      expect(database).toBeNull();
      expect(error?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });

    it("should say the browser keeps nothing when it refuses to open the database, with what it said", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      const [error] = await openDatabase();

      expect(error?.failure).toBe(EStorageFailure.UNAVAILABLE);
      expect(error?.message).toContain("The operation is insecure.");
    });

    it("should say the browser keeps nothing when it throws as it is asked", async () => {
      vi.stubGlobal("indexedDB", {
        open: () => {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      });

      expect((await openDatabase())[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });

    it("should give up on a browser that does not answer in time", async () => {
      vi.useFakeTimers();
      fake.silent = true;

      const opening = openDatabase();

      await vi.advanceTimersByTimeAsync(DATABASE_TIMEOUT + 1);

      expect((await opening)[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });

    it("should say that a newer version of the editor has changed the database, which this one does not open", async () => {
      fake.versions.set(DATABASE_NAME, 99);

      expect((await openDatabase())[0]?.failure).toBe(EStorageFailure.OUTDATED);
    });

    it("should say that an older version of the editor is in the way when it does not let go of the database", async () => {
      vi.useFakeTimers();
      fake.blocked = true;

      const opening = openDatabase();

      await vi.advanceTimersByTimeAsync(DATABASE_TIMEOUT + 1);

      expect((await opening)[0]?.failure).toBe(EStorageFailure.BLOCKED);
    });

    it("should be told of as the browser closes it by itself, and open anew the next time", async () => {
      const taken = vi.fn();
      const stop = watchDatabase(taken);

      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a" }));
      fake.clear();

      expect(taken).toHaveBeenCalledOnce();
      expect(await transact(PROJECTS_STORE, "readonly", store => store.getAll())).toEqual([null, []]);

      stop();
      fake.clear();

      expect(taken).toHaveBeenCalledOnce();
    });

    it.each(["AbortError", "UnknownError"])("should be asked for again while the browser is still clearing it away, which it may call %s", async (name) => {
      fake.refused = new DOMException("The connection was closed.", name);

      const opening = openDatabase();

      setTimeout(() => {
        fake.refused = null;
      }, 50);

      expect((await opening)[0]).toBeNull();
    });

    it("should try again the next time, after a failure", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");
      await openDatabase();
      fake.refused = null;

      expect((await openDatabase())[0]).toBeNull();
    });
  });

  describe("reading and writing", () => {
    it("should write a record whole, and read back a copy of it", async () => {
      const record = { id: "a", name: "Speedometer", nested: { count: 3 } };

      expect(await transact(PROJECTS_STORE, "readwrite", store => store.put(record))).toEqual([null, "a"]);

      const [, read] = await transact(PROJECTS_STORE, "readonly", store => store.get("a"));

      expect(read).toEqual(record);
      expect(read).not.toBe(record);
    });

    it("should give nothing for a key the store does not have", async () => {
      expect(await transact(PROJECTS_STORE, "readonly", store => store.get("missing"))).toEqual([null, undefined]);
    });

    it("should list every record of the store", async () => {
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a" }));
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "b" }));

      expect((await transact(PROJECTS_STORE, "readonly", store => store.getAll()))[1]).toEqual([{ id: "a" }, { id: "b" }]);
    });

    it("should write a record over the one of the same key, and delete one", async () => {
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "One" }));
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "Two" }));

      expect((await transact(PROJECTS_STORE, "readonly", store => store.get("a")))[1]).toEqual({ id: "a", name: "Two" });

      await transact(PROJECTS_STORE, "readwrite", store => store.delete("a"));

      expect((await transact(PROJECTS_STORE, "readonly", store => store.getAll()))[1]).toEqual([]);
    });

    it("should say that there is no room left, and keep the record that was there as it was", async () => {
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "One" }));
      fake.full = true;

      const [error, key] = await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "Two" }));

      expect(key).toBeNull();
      expect(error?.failure).toBe(EStorageFailure.FULL);

      fake.full = false;

      expect((await transact(PROJECTS_STORE, "readonly", store => store.get("a")))[1]).toEqual({ id: "a", name: "One" });
    });

    it("should count on nothing a transaction wrote until it is kept, and say so when the browser finds no room only then", async () => {
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "One" }));
      fake.late = true;

      const [error, written] = await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "Two" }));

      expect(written).toBeNull();
      expect(error?.failure).toBe(EStorageFailure.FULL);

      fake.late = false;

      expect((await transact(PROJECTS_STORE, "readonly", store => store.get("a")))[1]).toEqual({ id: "a", name: "One" });
    });

    it("should open the database anew when it lets nothing begin, as Firefox does once after it found no room, and do the same again", async () => {
      const [, first] = await openDatabase();
      const close = vi.spyOn(first!, "close");

      vi.spyOn(first!, "transaction").mockImplementation(() => {
        throw new DOMException("A mutation operation was attempted on a database that did not allow mutations.", "InvalidStateError");
      });

      expect(await Promise.all([
        transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a" })),
        transact(PICTURES_STORE, "readonly", store => store.getAll()),
      ])).toEqual([[null, "a"], [null, []]]);
      expect(await transact(PROJECTS_STORE, "readonly", store => store.getAll())).toEqual([null, [{ id: "a" }]]);
      expect((await openDatabase())[1]).not.toBe(first);
      expect(close).toHaveBeenCalledOnce();
    });

    describe("asked just as the browser clears it, which Firefox never answers", () => {
      const mute = { objectStore: () => ({ put: () => new EventTarget() }), addEventListener: () => {}, abort: () => {} } as unknown as IDBTransaction;

      it("should be asked again once it is told of as closed", async () => {
        const [, first] = await openDatabase();
        const begin = vi.spyOn(first!, "transaction").mockReturnValue(mute);
        const asked = transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a" }));

        await vi.waitFor(() => expect(begin).toHaveBeenCalledOnce());
        fake.clear();

        expect(await asked).toEqual([null, "a"]);
        expect(await transact(PROJECTS_STORE, "readonly", store => store.getAll())).toEqual([null, [{ id: "a" }]]);
      });

      it("should be asked again once it lets nothing begin where nobody was told that it is closed, which is told then", async () => {
        const [, first] = await openDatabase();
        const taken = vi.fn();
        const stop = watchDatabase(taken);

        vi.useFakeTimers();
        vi.spyOn(first!, "transaction").mockReturnValueOnce(mute).mockReturnValueOnce(mute).mockImplementation(() => {
          throw new DOMException("The connection is closed.", "InvalidStateError");
        });

        const asked = transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a" }));

        await vi.advanceTimersByTimeAsync(600);
        expect(taken).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(600);
        expect(await asked).toEqual([null, "a"]);
        expect(taken).toHaveBeenCalledOnce();
        expect(vi.getTimerCount()).toBe(0);
        stop();
      });
    });

    it("should say that the storage failed when the database that was opened anew lets nothing begin either", async () => {
      const { open } = fake.factory;

      vi.spyOn(fake.factory, "open").mockImplementation((name, version) => {
        const request = open(name, version);

        request.addEventListener("success", () => Object.assign(request.result, {
          transaction: () => {
            throw new DOMException("The connection is closing.", "InvalidStateError");
          },
        }));

        return request;
      });

      const [error] = await transact(PROJECTS_STORE, "readonly", store => store.getAll());

      expect(error?.failure).toBe(EStorageFailure.FAILED);
      expect(error?.message).toContain("The connection is closing.");
      expect(fake.factory.open).toHaveBeenCalledTimes(2);
    });

    it("should say that the browser keeps nothing when the database does not open", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect((await transact(PROJECTS_STORE, "readonly", store => store.getAll()))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });

    it("should keep the records of each store apart", async () => {
      await transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a" }));
      await transact(GAME_STORE, "readwrite", store => store.put({ size: 4 }, "a"));

      expect((await transact(PROJECTS_STORE, "readonly", store => store.get("a")))[1]).toEqual({ id: "a" });
      expect((await transact(GAME_STORE, "readonly", store => store.get("a")))[1]).toEqual({ size: 4 });
    });

    it("should write a record under the key it is given, in a store whose records do not hold their key", async () => {
      await transact(GAME_STORE, "readwrite", store => store.put(new Uint8Array([1, 2, 3]), "bytes"));

      expect((await transact(GAME_STORE, "readonly", store => store.get("bytes")))[1]).toEqual(new Uint8Array([1, 2, 3]));
      expect((await transact(GAME_STORE, "readonly", store => store.getAllKeys()))[1]).toEqual(["bytes"]);
    });

    it("should write everything one transaction is asked to, or none of it", async () => {
      await transact(GAME_STORE, "readwrite", (store) => {
        store.put(1, "one");

        return store.put(2, "two");
      });

      expect((await transact(GAME_STORE, "readonly", store => store.getAllKeys()))[1]).toEqual(["one", "two"]);

      fake.late = true;

      const [error] = await transact(GAME_STORE, "readwrite", (store) => {
        store.clear();

        return store.put(3, "three");
      });

      fake.late = false;

      expect(error?.failure).toBe(EStorageFailure.FULL);
      expect((await transact(GAME_STORE, "readonly", store => store.getAllKeys()))[1]).toEqual(["one", "two"]);
    });

    it("should empty a store", async () => {
      await transact(GAME_STORE, "readwrite", store => store.put(1, "one"));
      await transact(GAME_STORE, "readwrite", store => store.clear());

      expect((await transact(GAME_STORE, "readonly", store => store.getAllKeys()))[1]).toEqual([]);
    });

    it("should say that the storage failed when the record cannot be written", async () => {
      const [error] = await transact<IDBValidKey>(PROJECTS_STORE, "readwrite", store => store.put({ name: "No key" }));

      expect(error?.failure).toBe(EStorageFailure.FAILED);
      expect(error?.message).toContain("The record has no key.");
    });
  });

  describe("many records", () => {
    it("should be measured one by one, by their key, and be taken out together", async () => {
      await transact(PICTURES_STORE, "readwrite", store => store.put([1, 2, 3], "a"));
      await transact(PICTURES_STORE, "readwrite", store => store.put([1], "b"));

      expect(Array.from((await measureRecords(PICTURES_STORE, value => (value as Array<number>).length))[1] ?? [])).toEqual([["a", 3], ["b", 1]]);
      expect(await deleteRecords(PICTURES_STORE, ["a", "missing"])).toEqual([null, null]);
      expect(await deleteRecords(PICTURES_STORE, [])).toEqual([null, null]);
      expect(Array.from((await measureRecords(PICTURES_STORE, () => 0))[1]?.keys() ?? [])).toEqual(["b"]);
    });

    it("should be said why they cannot be", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect((await measureRecords(PICTURES_STORE, () => 0))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
      expect((await deleteRecords(PICTURES_STORE, ["a"]))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });
  });

  it("should give up on what is under way as the page is put away, and begin nothing more", async () => {
    vi.resetModules();
    await import("@satd/language/english");

    // It stays so for as long as the page is there, which that of the other tests is as well.
    const page = await import("./database.helper.ts");

    await page.transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "Before" }));
    fake.onWrite = page.stopDatabase;

    const [error] = await page.transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "Under way" }));

    fake.onWrite = null;

    expect(error).not.toBeNull();
    expect((await page.transact(PROJECTS_STORE, "readwrite", store => store.put({ id: "a", name: "After" })))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    expect((await transact(PROJECTS_STORE, "readonly", store => store.get("a")))[1]).toEqual({ id: "a", name: "Before" });
  });
});
