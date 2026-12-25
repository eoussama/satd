import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IFileTie } from "../types/tie.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeFileHandle } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { listTies, readTie } from "../storage/ties.helper.ts";
import { snapshotProject } from "./snapshot.helper.ts";
import { isSameFile, keepTie, toFileTie, toProjectFile } from "./tie.helper.ts";



const FILE = new FakeFileHandle("hud.satd.json");
const TIE: IFileTie = { name: "hud.satd.json", handle: FILE.asHandle(), modifiedAt: 1000, text: "a", content: "b" };

let fake: IFakeIndexedDb;

describe("what ties a project to its file", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should tell of a file that has the project as it is, and of one that was left behind", () => {
    const tie = toFileTie({ name: "hud.satd.json", text: "{}", modifiedAt: 5, handle: null }, snapshotProject());

    expect(toProjectFile(tie)).toMatchObject({ ...tie, left: null });
    expect(toProjectFile({ ...tie, content: "else" }).left).not.toBeNull();
  });

  it("should know one file by the way back to it, whatever it is called and holds", async () => {
    expect(await isSameFile(TIE, { ...TIE, name: "renamed.satd.json", text: "z" })).toBe(true);
    expect(await isSameFile(TIE, { ...TIE, handle: new FakeFileHandle("hud.satd.json").asHandle() })).toBe(false);
  });

  it("should know one file by its name and what it holds where the browser gives no way back", async () => {
    const tie = { ...TIE, handle: null };

    expect(await isSameFile(tie, { ...tie, modifiedAt: 9 })).toBe(true);
    expect(await isSameFile(tie, { ...tie, text: "z" })).toBe(false);
    expect(await isSameFile(tie, { ...tie, name: "hud (1).satd.json" })).toBe(false);
    expect(await isSameFile(TIE, tie)).toBe(false);
  });

  it("should take two files for two when the browser fails to hold them against each other", async () => {
    const handle = { kind: "file", isSameEntry: async () => Promise.reject(new Error("no")) } as unknown as FileSystemFileHandle;

    expect(await isSameFile({ ...TIE, handle }, TIE)).toBe(false);
  });

  it("should be kept for one project alone: the file holds the one that was saved to it last", async () => {
    await keepTie("one", TIE);
    await keepTie("other", { ...TIE, handle: new FakeFileHandle("menu.satd.json").asHandle(), name: "menu.satd.json" });
    await keepTie("two", { ...TIE, text: "c" });

    expect(await readTie("one")).toEqual([null, null]);
    expect(Array.from((await listTies())[1]?.keys() ?? [])).toEqual(["other", "two"]);
  });

  it("should fail at nothing in a browser that keeps nothing", async () => {
    fake.full = true;

    await expect(keepTie("one", TIE)).resolves.toBeUndefined();
  });
});
