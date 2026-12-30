import type { IFakeIndexedDb } from "../../test/indexeddb.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { closeDatabase } from "./database.helper.ts";
import { deletePicture, hasPicture, parsePictureRecord, readPicture, writePicture } from "./pictures.helper.ts";



const PICTURE = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

let fake: IFakeIndexedDb;

describe("the picture of a project as the browser keeps it", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be read as it was written, under the project it is of", async () => {
    expect(await writePicture("one", PICTURE)).toEqual([null, null]);
    expect(await readPicture("one")).toEqual([null, PICTURE]);
    expect(await readPicture("two")).toEqual([null, null]);
  });

  it("should be known to be there without being read, and not to be where the browser keeps nothing", async () => {
    await writePicture("one", PICTURE);

    expect(await Promise.all(["one", "two"].map(hasPicture))).toEqual([true, false]);

    closeDatabase();
    vi.stubGlobal("indexedDB", undefined);

    expect(await hasPicture("one")).toBe(false);
  });

  it("should take the place of the one that was kept for the project", async () => {
    await writePicture("one", PICTURE);
    await writePicture("one", { ...PICTURE, name: "other.jpg", type: "image/jpeg" });

    expect((await readPicture("one"))[1]?.name).toBe("other.jpg");
  });

  it("should be taken out of the browser, which is no failure when there is none", async () => {
    await writePicture("one", PICTURE);

    expect(await deletePicture("one")).toEqual([null, null]);
    expect(await readPicture("one")).toEqual([null, null]);
    expect(await deletePicture("one")).toEqual([null, null]);
  });

  it("should not be read from what is no picture", () => {
    expect(parsePictureRecord(null)).toBeNull();
    expect(parsePictureRecord({ name: "server.png", type: "image/png" })).toBeNull();
    expect(parsePictureRecord({ name: 4, type: "image/png", bytes: PICTURE.bytes })).toBeNull();
    expect(parsePictureRecord({ ...PICTURE, type: null })).toBeNull();
    expect(parsePictureRecord({ ...PICTURE, bytes: [137, 80] })).toBeNull();
  });

  it("should say that there is no room left when the browser has none", async () => {
    fake.full = true;

    expect((await writePicture("one", PICTURE))[0]?.failure).toBe(EStorageFailure.FULL);
  });

  it("should say that the browser keeps nothing when the database does not open", async () => {
    fake.refused = new DOMException("The operation is insecure.", "SecurityError");

    expect((await readPicture("one"))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
  });
});
