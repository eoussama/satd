import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { DATABASE_NAME, TIES_STORE } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { closeDatabase } from "./database.helper.ts";
import { deleteTie, listTies, parseFileTie, readTie, writeTie } from "./ties.helper.ts";



const HANDLE = { kind: "file", name: "hud.satd.json" } as FileSystemFileHandle;
const TIE: IFileTie = { name: "hud.satd.json", handle: HANDLE, modifiedAt: 1000, text: "a", content: "b" };

let fake: IFakeIndexedDb;

describe("what ties a project to its file, as the browser keeps it", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be read as it was written, under the project it is of", async () => {
    expect(await writeTie("one", TIE)).toEqual([null, null]);
    expect(await readTie("one")).toEqual([null, TIE]);
    expect(await readTie("two")).toEqual([null, null]);
  });

  it("should be listed by project, without what ties none", async () => {
    await writeTie("one", TIE);
    await writeTie("two", { ...TIE, name: "menu.satd.json", handle: null });
    fake.databases.get(DATABASE_NAME)?.get(TIES_STORE)?.set("three", { id: "three", name: 7 });

    const [, ties] = await listTies();

    expect(Array.from(ties ?? [])).toEqual([["one", TIE], ["two", { ...TIE, name: "menu.satd.json", handle: null }]]);
  });

  it("should be taken out of the browser, which is no failure when there is none", async () => {
    await writeTie("one", TIE);

    expect(await deleteTie("one")).toEqual([null, null]);
    expect(await readTie("one")).toEqual([null, null]);
    expect(await deleteTie("one")).toEqual([null, null]);
  });

  it("should be kept without the way back to the file in a browser that does not keep that", async () => {
    fake.handles = false;
    await writeTie("one", TIE);

    expect((await readTie("one"))[1]).toEqual({ ...TIE, handle: null });
  });

  it("should not be read from what is none", () => {
    expect(parseFileTie(null)).toBeNull();
    expect(parseFileTie({ ...TIE, name: null })).toBeNull();
    expect(parseFileTie({ ...TIE, modifiedAt: "yesterday" })).toBeNull();
    expect(parseFileTie({ ...TIE, text: 4 })).toBeNull();
    expect(parseFileTie({ ...TIE, handle: "hud.satd.json" })).toEqual({ ...TIE, handle: null });
    expect(parseFileTie({ ...TIE, handle: { kind: "directory" } })).toEqual({ ...TIE, handle: null });
  });

  it("should say that there is no room left when the browser has none", async () => {
    fake.full = true;

    expect((await writeTie("one", TIE))[0]?.failure).toBe(EStorageFailure.FULL);
  });
});
