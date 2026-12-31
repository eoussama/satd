import type { IFakeIndexedDb } from "../../test/indexeddb.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../consts/storage.const.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { createProject, serializeProject } from "../project/project.helper.ts";
import { closeDatabase, openDatabase } from "./database.helper.ts";
import { deleteProject, hasProject, listProjects, parseAsideProject, parseProjectRecord, readProject, readProjectRecord, toProjectRecord, writeProject, writeProjectRecord } from "./projects.helper.ts";



const SPEEDOMETER = createProject(
  createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "Frame" }), createTextDraw({ id: "b", name: "Needle" })] }),
  { hidden: ["b"], screen: { width: 1280, height: 720 }, camera: { x: -40, y: 12, zoom: 2 } },
);

const MENU = createProject(createDocument({ name: "Menu" }));

let fake: IFakeIndexedDb;

/**
 * @description
 * Put something in the store of the projects behind the editor's back, as another build or a broken browser would
 *
 * @param key - The key to put it under
 * @param value - What to put there
 * @returns A promise that settles once the store has it
 */
async function plant(key: string, value: unknown): Promise<void> {
  await openDatabase();
  fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set(key, value);
}

describe("the projects the browser keeps", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  describe("the record of a project", () => {
    it("should hold the project as the text the editor saves, with what the lists show of it", () => {
      expect(toProjectRecord("one", SPEEDOMETER, 1000)).toEqual({
        version: 1,
        id: "one",
        name: "Speedometer",
        count: 2,
        updatedAt: 1000,
        project: serializeProject(SPEEDOMETER),
      });
    });
  });

  describe("a record that is not trusted", () => {
    it("should be read as it is when it is a record this build reads", () => {
      const record = toProjectRecord("one", SPEEDOMETER, 1000);

      expect(parseProjectRecord(JSON.parse(JSON.stringify(record)))).toEqual(record);
    });

    it("should leave out what a record does not have", () => {
      expect(parseProjectRecord({ ...toProjectRecord("one", MENU, 1000), owner: "someone" })).toEqual(toProjectRecord("one", MENU, 1000));
    });

    it("should be no record when anything of it is missing or of another type", () => {
      const record = toProjectRecord("one", MENU, 1000);

      expect(parseProjectRecord(null)).toBeNull();
      expect(parseProjectRecord("a text")).toBeNull();
      expect(parseProjectRecord({ ...record, version: 2 })).toBeNull();
      expect(parseProjectRecord({ ...record, id: 7 })).toBeNull();
      expect(parseProjectRecord({ ...record, name: null })).toBeNull();
      expect(parseProjectRecord({ ...record, count: "1" })).toBeNull();
      expect(parseProjectRecord({ ...record, updatedAt: Number.NaN })).toBeNull();
      expect(parseProjectRecord({ ...record, project: { version: 1 } })).toBeNull();
    });
  });

  describe("keeping a project", () => {
    it("should keep the project as one record, and tell what the lists show of it", async () => {
      expect(await writeProject("one", SPEEDOMETER, 1000)).toEqual([null, { id: "one", name: "Speedometer", count: 2, updatedAt: 1000 }]);
      expect(fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.get("one")).toEqual(toProjectRecord("one", SPEEDOMETER, 1000));
      expect(fake.writes).toBe(1);
    });

    it("should keep a project in place of what was kept of it", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      await writeProject("one", MENU, 2000);

      expect(await listProjects()).toEqual([null, [{ id: "one", name: "Menu", count: 0, updatedAt: 2000 }]]);
    });

    it("should say that there is no room left, and keep what it kept of the project before", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      fake.full = true;

      const [error, summary] = await writeProject("one", MENU, 2000);

      expect(summary).toBeNull();
      expect(error?.failure).toBe(EStorageFailure.FULL);

      fake.full = false;

      expect((await readProject("one"))[1]?.project).toEqual(SPEEDOMETER);
    });

    it("should say that the browser keeps nothing when it does", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect((await writeProject("one", SPEEDOMETER, 1000))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
      expect((await writeProject("one", SPEEDOMETER, 1000, 0))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });
  });

  describe("a project that was put aside", () => {
    it("should be read with its record and when the window last knew the browser to keep it", () => {
      const record = toProjectRecord("one", SPEEDOMETER, 2000);

      expect(parseAsideProject({ record, since: 1000 })).toEqual({ record, since: 1000 });
      expect(parseAsideProject({ record: { ...record, extra: true }, since: 0, more: 1 })).toEqual({ record, since: 0 });
      expect(parseAsideProject({ record, since: 0, picture: "4 server.png" })).toEqual({ record, since: 0, picture: "4 server.png" });
      expect(parseAsideProject({ record, since: 0, picture: 4 })).toEqual({ record, since: 0 });
    });

    it("should not be what lacks either, nor what is something else", () => {
      const record = toProjectRecord("one", SPEEDOMETER, 2000);

      expect(parseAsideProject(record)).toBeNull();
      expect(parseAsideProject({ record })).toBeNull();
      expect(parseAsideProject({ record, since: "1000" })).toBeNull();
      expect(parseAsideProject({ record, since: Number.NaN })).toBeNull();
      expect(parseAsideProject({ record: { ...record, version: 2 }, since: 1000 })).toBeNull();
      expect(parseAsideProject({ since: 1000 })).toBeNull();
      expect(parseAsideProject("a text")).toBeNull();
      expect(parseAsideProject(null)).toBeNull();
    });
  });

  describe("keeping a project a window knows the last keeping of", () => {
    it("should write it when the browser keeps none, or keeps it as the window knows it", async () => {
      expect(await writeProject("one", SPEEDOMETER, 1000, 0)).toEqual([null, { id: "one", name: "Speedometer", count: 2, updatedAt: 1000 }]);
      expect(await writeProject("one", MENU, 2000, 1000)).toEqual([null, { id: "one", name: "Menu", count: 0, updatedAt: 2000 }]);
      expect((await readProject("one"))[1]?.project).toEqual(MENU);
      expect(fake.writes).toBe(2);
    });

    it("should write it again at the time it was kept, as when only where it is looked at from changed", async () => {
      await writeProject("one", SPEEDOMETER, 1000);

      expect((await writeProject("one", MENU, 1000, 1000))[1]?.updatedAt).toBe(1000);
      expect((await readProject("one"))[1]?.project).toEqual(MENU);
    });

    it("should not write over a version the browser kept later, say so, and leave that one as it is", async () => {
      await writeProject("one", SPEEDOMETER, 3000);

      const [error, summary] = await writeProject("one", MENU, 4000, 1000);

      expect(summary).toBeNull();
      expect(error?.failure).toBe(EStorageFailure.ELSEWHERE);
      expect(error?.message).toBe("This browser keeps a later version of the project than this window has.");
      expect((await readProjectRecord("one"))[1]).toEqual(toProjectRecord("one", SPEEDOMETER, 3000));
      expect(fake.writes).toBe(1);
    });

    it("should not write over a project the window never knew the browser to keep", async () => {
      await writeProject("one", SPEEDOMETER, 3000);

      expect((await writeProject("one", MENU, 4000, 0))[0]?.failure).toBe(EStorageFailure.ELSEWHERE);
      expect((await readProject("one"))[1]?.project).toEqual(SPEEDOMETER);
    });

    it("should write over what is kept under the id and is no record this build reads", async () => {
      await plant("one", { id: "one", name: "No version" });

      expect((await writeProject("one", MENU, 4000, 0))[0]).toBeNull();
      expect((await readProject("one"))[1]?.project).toEqual(MENU);
    });

    it("should say that there is no room left when the writing fails, and not that the project is kept elsewhere", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      fake.full = true;

      expect((await writeProject("one", MENU, 2000, 1000))[0]?.failure).toBe(EStorageFailure.FULL);
    });

    it("should write whatever the browser keeps when the window does not say what it knows", async () => {
      await writeProject("one", SPEEDOMETER, 3000);

      expect((await writeProject("one", MENU, 1000))[0]).toBeNull();
      expect((await readProject("one"))[1]?.project).toEqual(MENU);
    });
  });

  describe("reading a project", () => {
    it("should read the project back as it was kept, with what the lists show of it and when it was kept", async () => {
      await writeProject("one", SPEEDOMETER, 1000);

      expect(await readProject("one")).toEqual([null, { project: SPEEDOMETER, summary: { id: "one", name: "Speedometer", count: 2, updatedAt: 1000 } }]);
    });

    it("should read nothing for an id the browser keeps no project under", async () => {
      expect(await readProject("missing")).toEqual([null, null]);
    });

    it("should refuse a record whose project the model cannot read, say what the model says, and leave the record where it is", async () => {
      const record = { ...toProjectRecord("one", SPEEDOMETER, 1000), project: JSON.stringify({ version: 1, document: { version: 1, name: 7, textdraws: [] } }) };

      await plant("one", record);

      const [error, project] = await readProject("one");

      expect(project).toBeNull();
      expect(error?.failure).toBe(EStorageFailure.UNREADABLE);
      expect(error?.message).toContain("name: expected a string");
      expect((await readProjectRecord("one"))[1]).toEqual(record);
    });

    it("should refuse a record whose project is cut short", async () => {
      await plant("one", { ...toProjectRecord("one", SPEEDOMETER, 1000), project: "{\"version\":1,\"docu" });

      expect((await readProject("one"))[0]?.failure).toBe(EStorageFailure.UNREADABLE);
    });

    it("should take what is not a record this build reads for no project", async () => {
      await plant("one", { ...toProjectRecord("one", SPEEDOMETER, 1000), version: 2 });
      await plant("two", { id: "two", name: "No version" });
      await plant("three", "a text");

      expect(await readProject("one")).toEqual([null, null]);
      expect(await readProject("two")).toEqual([null, null]);
      expect(await readProject("three")).toEqual([null, null]);
    });

    it("should say that the browser keeps nothing when it does", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect((await readProject("one"))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
      expect((await readProjectRecord("one"))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });
  });

  describe("listing the projects", () => {
    it("should list nothing in a browser that keeps none", async () => {
      expect(await listProjects()).toEqual([null, []]);
    });

    it("should list what the lists show of each project, the one kept last first", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      await writeProject("two", MENU, 3000);
      await writeProject("three", SPEEDOMETER, 2000);

      expect((await listProjects())[1]).toEqual([
        { id: "two", name: "Menu", count: 0, updatedAt: 3000 },
        { id: "three", name: "Speedometer", count: 2, updatedAt: 2000 },
        { id: "one", name: "Speedometer", count: 2, updatedAt: 1000 },
      ]);
    });

    it("should leave out what is not the record of a project", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      await plant("two", { ...toProjectRecord("two", MENU, 2000), version: 9 });
      await plant("three", { ...toProjectRecord("three", MENU, 2000), updatedAt: "yesterday" });
      await plant("four", null);

      expect((await listProjects())[1]?.map(project => project.id)).toEqual(["one"]);
    });

    it("should list a project whose text cannot be read, which is only found out when it is opened", async () => {
      await plant("one", { ...toProjectRecord("one", SPEEDOMETER, 1000), project: "not a project" });

      expect((await listProjects())[1]).toHaveLength(1);
    });

    it("should say that the browser keeps nothing when it does", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect((await listProjects())[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });
  });

  describe("looking for a project", () => {
    it("should find what is kept under its id, whether it can be read or not", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      await plant("two", { ...toProjectRecord("two", MENU, 2000), version: 9 });

      expect(await hasProject("one")).toEqual([null, true]);
      expect(await hasProject("two")).toEqual([null, true]);
      expect(await hasProject("three")).toEqual([null, false]);
    });

    it("should say that the browser keeps nothing when it does", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      expect((await hasProject("one"))[0]?.failure).toBe(EStorageFailure.UNAVAILABLE);
    });
  });

  describe("deleting a project", () => {
    it("should take the project out of the browser, and leave the others", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      await writeProject("two", MENU, 2000);

      expect(await deleteProject("one")).toEqual([null, null]);
      expect((await listProjects())[1]?.map(project => project.id)).toEqual(["two"]);
    });

    it("should fail at nothing for a project the browser does not keep", async () => {
      expect(await deleteProject("missing")).toEqual([null, null]);
    });

    it("should bring a deleted project back from its record, as it was", async () => {
      await writeProject("one", SPEEDOMETER, 1000);

      const [, record] = await readProjectRecord("one");

      await deleteProject("one");

      expect(await writeProjectRecord(record!)).toEqual([null, { id: "one", name: "Speedometer", count: 2, updatedAt: 1000 }]);
      expect((await readProject("one"))[1]?.project).toEqual(SPEEDOMETER);
    });

    it("should say why a project could not be deleted", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      fake.full = true;

      expect((await deleteProject("one"))[0]?.failure).toBe(EStorageFailure.FULL);
    });
  });
});
