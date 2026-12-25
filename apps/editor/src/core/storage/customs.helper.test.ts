import type { IFakeIndexedDb } from "../../test/indexeddb.ts";

import { hashBytes } from "@satd/game";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { CUSTOMS_STORE, DATABASE_NAME } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { readCustomFile, writeCustomFiles } from "./customs.helper.ts";
import { closeDatabase } from "./database.helper.ts";



const BYTES = Uint8Array.from([1, 2, 3]);
const HASH = hashBytes(BYTES);

let fake: IFakeIndexedDb;

describe("the files of custom models as the browser keeps them", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be read back under the hash of their bytes", async () => {
    expect(await writeCustomFiles(new Map([[HASH, BYTES]]))).toEqual([null, null]);
    expect(await readCustomFile(HASH)).toEqual([null, BYTES]);
  });

  it("should not be there when the browser never had them, or has something else under their hash", async () => {
    expect(await readCustomFile(HASH)).toEqual([null, null]);

    await writeCustomFiles(new Map([[HASH, BYTES]]));

    const store = fake.databases.get(DATABASE_NAME)!.get(CUSTOMS_STORE)!;

    store.set(HASH, Uint8Array.from([1, 2, 4]));
    expect(await readCustomFile(HASH)).toEqual([null, null]);
    store.set(HASH, "bytes");
    expect(await readCustomFile(HASH)).toEqual([null, null]);
  });

  it("should say why they cannot be kept, and take no files for nothing to do", async () => {
    expect(await writeCustomFiles(new Map())).toEqual([null, null]);
    fake.full = true;
    expect((await writeCustomFiles(new Map([[HASH, BYTES]])))[0]?.failure).toBe(EStorageFailure.FULL);
  });
});
