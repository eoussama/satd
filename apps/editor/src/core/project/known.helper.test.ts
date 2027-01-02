import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IOpenedFile } from "../types/file.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { FakeFileHandle } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../consts/storage.const.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { toProjectRecord, writeProject, writeProjectRecord } from "../storage/projects.helper.ts";
import { keepProject } from "./autosave.helper.ts";
import { serializeFile } from "./content.helper.ts";
import { findKnownProject } from "./known.helper.ts";
import { createProject } from "./project.helper.ts";
import { restoreSession } from "./session.helper.ts";
import { keepTie, toFileTie } from "./tie.helper.ts";



const HUD = createProject(createDocument({ name: "Hud", textdraws: [createTextDraw({ id: "a", name: "A" })] }));
const MENU = createProject(createDocument({ name: "Menu", textdraws: [createTextDraw({ id: "m", name: "M" })] }));
const RADAR = createProject(createDocument({ name: "Radar" }));

let fake: IFakeIndexedDb;

/**
 * @description
 * Make a file as the editor reads one
 *
 * @param init - What of it is not as any other
 * @returns The file
 */
function createFile(init: Partial<IOpenedFile> = {}): IOpenedFile {
  return { name: "hud.satd.json", text: serializeFile(HUD, null), modifiedAt: 1000, handle: null, ...init };
}

describe("the project a file is of", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    await writeProject("one", HUD, 1000);
    await writeProject("two", MENU, 2000);
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
    await restoreSession();
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be the one that is tied to the very file before the one whose id it says", async () => {
    const handle = new FakeFileHandle("menu.satd.json").asHandle();
    const file = createFile({ name: "menu.satd.json", handle });

    await keepTie("two", toFileTie({ ...file, text: "before" }, MENU));

    expect(await findKnownProject(file, { id: "one", project: HUD })).toMatchObject({ id: "two", isTied: true, changedAt: 2000, tie: { name: "menu.satd.json" } });
  });

  it("should be the one whose id it says before one that holds the same", async () => {
    expect(await findKnownProject(createFile(), { id: "two", project: HUD })).toMatchObject({ id: "two", isTied: false, tie: null, project: { document: { name: "Menu" } } });
  });

  it("should be one that holds the same under the same name when it says no id", async () => {
    expect(await findKnownProject(createFile(), { id: null, project: HUD })).toMatchObject({ id: "one", isTied: false });
    expect(await findKnownProject(createFile(), { id: "elsewhere", project: RADAR })).toBeNull();
  });

  it("should not be a template, which is begun with and never opened", async () => {
    const [, template] = await writeProjectRecord({ ...toProjectRecord("three", RADAR, 3000), isTemplate: true });

    useProjectStore.getState().keep(template!, null);

    expect(await findKnownProject(createFile(), { id: null, project: RADAR })).toBeNull();
    expect(await findKnownProject(createFile(), { id: "three", project: RADAR })).toBeNull();
  });

  it("should be known as it is being edited when it is the one that is open", async () => {
    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "Hud of the server" }));

    expect((await findKnownProject(createFile(), { id: "one", project: HUD }))?.project.document.name).toBe("Hud of the server");
  });

  it("should not be one that cannot be read", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("two", { ...toProjectRecord("two", MENU, 2000), project: "{}" });

    expect(await findKnownProject(createFile(), { id: "two", project: HUD })).toBeNull();
  });
});
