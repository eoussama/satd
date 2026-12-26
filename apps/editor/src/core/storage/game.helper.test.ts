import type { ISourceFile } from "@satd/game";

import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IGameIndex } from "../types/game.type.ts";

import { hashBytes, restoreGameCache } from "@satd/game";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { GAME_INDEX_VERSION } from "../consts/game.const.ts";
import { DATABASE_NAME, GAME_STORE } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { closeDatabase } from "./database.helper.ts";
import { addGameFiles, clearGame, parseGameIndex, readGameFile, readGameFolder, readGameIndex, removeGameFiles, toKeptFile, writeGameFiles, writeGameFolder } from "./game.helper.ts";



/**
 * @description
 * Make a file of the game as it is once read, from the bytes it holds
 *
 * @param path - Its place in the game's folder
 * @param bytes - Its bytes
 * @returns The file, with its size and the hash of its bytes
 */
function file(path: string, bytes: ReadonlyArray<number>): ISourceFile {
  const data = Uint8Array.from(bytes);

  return { path, size: data.length, hash: hashBytes(data), bytes: data };
}

const DATA = file("data/fonts.dat", [1, 2, 3]);
const SHEETS = file("models/fonts.txd", [4, 5, 6, 7]);
const MODEL = file("models/gta3.img/infernus.dff", [7, 8, 9]);
const INDEX: IGameIndex = {
  version: GAME_INDEX_VERSION,
  root: "GTA San Andreas",
  readAt: 1000,
  files: [DATA, SHEETS].map(({ path, size, hash }) => ({ path, name: path, size, hash })),
  archives: ["models/gta3.img"],
  problems: [],
};
const FOLDER = { kind: "directory", name: "GTA San Andreas" } as unknown as FileSystemDirectoryHandle;

let fake: IFakeIndexedDb;

describe("the game as the browser keeps it", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  describe("the index", () => {
    it("should be read as it was written", async () => {
      await writeGameFiles(INDEX, [DATA, SHEETS], true);

      expect(await readGameIndex()).toEqual([null, INDEX]);
    });

    it("should be nothing while the browser keeps nothing of the game", async () => {
      expect(await readGameIndex()).toEqual([null, null]);
    });

    it("should not be read from what is no index, or is one in another version", () => {
      expect(parseGameIndex(null)).toBeNull();
      expect(parseGameIndex("index")).toBeNull();
      expect(parseGameIndex({ ...INDEX, version: 2 })).toBeNull();
      expect(parseGameIndex({ ...INDEX, files: "none" })).toBeNull();
      expect(parseGameIndex({ ...INDEX, readAt: "then" })).toBeNull();
      expect(parseGameIndex({ ...INDEX, root: 4 })).toBeNull();
    });

    it("should leave out what it lists that tells of no file, and what is no problem", () => {
      const index = parseGameIndex({ ...INDEX, files: [...INDEX.files, { path: "models/hud.txd" }, null], problems: [{ code: "invalid-dictionary", path: "models/hud.txd", message: "Wrong." }, { code: 4 }] });

      expect(index?.files).toEqual(INDEX.files);
      expect(index?.problems).toEqual([{ code: "invalid-dictionary", path: "models/hud.txd", message: "Wrong." }]);
    });

    it("should say that the browser keeps nothing when the database does not open", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect((await readGameIndex())[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });
  });

  describe("a file", () => {
    it("should be kept under its place in the form the game package stores a game in, which reads it back and checks it", async () => {
      await writeGameFiles(INDEX, [DATA, SHEETS], true);

      const [error, kept] = await readGameFile("models/fonts.txd");
      const { cache, problems } = restoreGameCache(kept);

      expect(error).toBeNull();
      expect(problems).toEqual([]);
      expect(cache.files.get("models/fonts.txd")).toEqual(SHEETS);
    });

    it("should be nothing under a place the browser keeps no file of", async () => {
      await writeGameFiles(INDEX, [DATA], true);

      expect(await readGameFile("models/hud.txd")).toEqual([null, undefined]);
    });

    it("should be written over the one that was kept under its place, and leave the others as they were", async () => {
      const changed = file("data/fonts.dat", [9, 9]);

      await writeGameFiles(INDEX, [DATA, SHEETS], true);
      await writeGameFiles({ ...INDEX, readAt: 2000 }, [changed], false);

      expect(restoreGameCache((await readGameFile("data/fonts.dat"))[1]).cache.files.get("data/fonts.dat")).toEqual(changed);
      expect(restoreGameCache((await readGameFile("models/fonts.txd"))[1]).cache.files.get("models/fonts.txd")).toEqual(SHEETS);
      expect((await readGameIndex())[1]?.readAt).toBe(2000);
    });

    it("should be the only ones kept once files take the place of everything", async () => {
      await writeGameFiles(INDEX, [DATA, SHEETS], true);
      await writeGameFiles({ ...INDEX, files: [INDEX.files[0]!] }, [DATA], true);

      expect((await readGameFile("models/fonts.txd"))[1]).toBeUndefined();
      expect([...fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.keys()].toSorted()).toEqual(["file:data/fonts.dat", "index"]);
    });

    it("should be written with the others and the index or not at all, when the browser has no room left", async () => {
      await writeGameFiles(INDEX, [DATA], true);
      fake.late = true;

      const [error] = await writeGameFiles({ ...INDEX, readAt: 2000 }, [SHEETS], true);

      fake.late = false;

      expect(error?.failure).toBe(EStorageFailure.FULL);
      expect((await readGameIndex())[1]?.readAt).toBe(1000);
      expect((await readGameFile("data/fonts.dat"))[1]).toBeDefined();
      expect((await readGameFile("models/fonts.txd"))[1]).toBeUndefined();
    });
  });

  describe("files that are added", () => {
    it("should be kept beside the others, with the index that tells of them all", async () => {
      await writeGameFiles(INDEX, [DATA, SHEETS], true);
      await addGameFiles([MODEL]);

      const [, index] = await readGameIndex();

      expect(index).toEqual({ ...INDEX, files: [...INDEX.files, toKeptFile(MODEL)] });
      expect(restoreGameCache((await readGameFile(MODEL.path))[1]).cache.files.get(MODEL.path)).toEqual(MODEL);
      expect((await readGameFile(DATA.path))[1]).toBeDefined();
    });

    it("should be told of once when they are added again", async () => {
      await writeGameFiles(INDEX, [DATA, SHEETS], true);
      await addGameFiles([MODEL]);
      await addGameFiles([MODEL]);

      expect((await readGameIndex())[1]?.files).toHaveLength(3);
    });

    it("should not be kept once the game was forgotten", async () => {
      expect(await addGameFiles([MODEL])).toEqual([null, null]);
      expect(await readGameIndex()).toEqual([null, null]);
      expect((await readGameFile(MODEL.path))[1]).toBeUndefined();
    });
  });

  describe("files that are let go of", () => {
    it("should be gone with what the index tells of them, and leave the others as they were", async () => {
      await writeGameFiles(INDEX, [DATA, SHEETS], true);
      await addGameFiles([MODEL]);
      expect(await removeGameFiles([MODEL.path, "models/none.dff"])).toEqual([null, null]);

      expect(await readGameIndex()).toEqual([null, INDEX]);
      expect((await readGameFile(MODEL.path))[1]).toBeUndefined();
      expect((await readGameFile(DATA.path))[1]).toBeDefined();
    });

    it("should be no failure when nothing is kept of the game", async () => {
      expect(await removeGameFiles([MODEL.path])).toEqual([null, null]);
      expect(await readGameIndex()).toEqual([null, null]);
    });
  });

  describe("the folder", () => {
    it("should be kept as the browser gave it, and read back", async () => {
      expect(await writeGameFolder(FOLDER)).toEqual([null, null]);
      expect(await readGameFolder()).toEqual([null, FOLDER]);
    });

    it("should be none while the browser keeps none, or keeps something else in its place", async () => {
      expect(await readGameFolder()).toEqual([null, null]);

      fake.databases.get(DATABASE_NAME)?.get(GAME_STORE)?.set("folder", { kind: "file", name: "fonts.dat" });

      expect(await readGameFolder()).toEqual([null, null]);
    });

    it("should be let go of", async () => {
      await writeGameFolder(FOLDER);
      await writeGameFolder(null);

      expect(await readGameFolder()).toEqual([null, null]);
    });

    it("should stay when files take the place of everything that was kept", async () => {
      await writeGameFolder(FOLDER);
      await writeGameFiles(INDEX, [DATA], true);

      expect(await readGameFolder()).toEqual([null, FOLDER]);
    });
  });

  describe("forgetting", () => {
    it("should take the files, the index and the folder out of the browser", async () => {
      await writeGameFolder(FOLDER);
      await writeGameFiles(INDEX, [DATA, SHEETS], true);

      expect(await clearGame()).toEqual([null, null]);
      expect(await readGameIndex()).toEqual([null, null]);
      expect(await readGameFolder()).toEqual([null, null]);
      expect(fake.databases.get(DATABASE_NAME)?.get(GAME_STORE)?.size).toBe(0);
    });

    it("should be no failure when nothing is kept", async () => {
      expect(await clearGame()).toEqual([null, null]);
    });
  });
});
