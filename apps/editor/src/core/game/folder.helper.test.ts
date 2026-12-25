import type { IFakeIndexedDb } from "../../test/indexeddb.ts";

import { findGameFolder, toSourceFile } from "@satd/game";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { toListing } from "../../test/listing.ts";
import { DATABASE_NAME, GAME_STORE } from "../consts/storage.const.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writeGameFiles } from "../storage/game.helper.ts";
import { isArchivePlace, placeFiles, toFolder, toGameFile, toKeptFiles } from "./folder.helper.ts";



const BYTES = Uint8Array.from([1, 2, 3, 4, 5]);
const KEPT = { path: "models/txd/ld_test.txd", name: "models/txd/LD_TEST.txd", size: 5, hash: toSourceFile("x", BYTES).hash };

let fake: IFakeIndexedDb;

describe("the files of a game folder", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should tell an archive of models from any other file, by its place", () => {
    expect(isArchivePlace("models/gta3.img")).toBe(true);
    expect(isArchivePlace("samp/samp.img")).toBe(true);
    expect(isArchivePlace("data/paths/carrec.img")).toBe(false);
    expect(isArchivePlace("models/hud.txd")).toBe(false);
  });

  it("should read a file the browser handed over whole, or a part of it", async () => {
    const [listed] = toListing(new Map([["models/gta3.img", BYTES]]));
    const file = toGameFile(listed!);

    expect(file).toMatchObject({ path: "GTA San Andreas/models/gta3.img", size: 5 });
    expect(await file.read()).toEqual(BYTES);
    expect(await file.read(3)).toEqual(Uint8Array.from([4, 5]));
    expect(await file.read(1, 2)).toEqual(Uint8Array.from([2, 3]));
  });

  it("should tell the files of a folder by their places, with their names as they are written, and make a folder of them again", () => {
    const placed = placeFiles(findGameFolder(toListing(new Map([["models/txd/LD_TEST.txd", BYTES], ["data/fonts.dat", BYTES]])).map(toGameFile)));

    expect(placed.map(({ place, file }) => [place, file.path])).toEqual([["models/txd/ld_test.txd", "models/txd/LD_TEST.txd"], ["data/fonts.dat", "data/fonts.dat"]]);
    expect([...toFolder(placed).files.keys()]).toEqual(["models/txd/ld_test.txd", "data/fonts.dat"]);
  });

  it("should read a file that is kept when it is asked for, and say so when the browser let go of it", async () => {
    await writeGameFiles({ version: 1, root: null, readAt: 0, files: [KEPT], archives: [], problems: [] }, [toSourceFile(KEPT.path, BYTES)], true);

    const [kept] = toKeptFiles([KEPT]);

    expect(kept).toMatchObject({ place: KEPT.path, file: { path: KEPT.name, size: 5 } });
    expect(await kept!.file.read()).toEqual(BYTES);
    expect(await kept!.file.read(1, 2)).toEqual(Uint8Array.from([2, 3]));

    fake.databases.get(DATABASE_NAME)!.get(GAME_STORE)!.delete(`file:${KEPT.path}`);

    await expect(kept!.file.read()).rejects.toThrow("This browser no longer keeps it.");
  });
});
