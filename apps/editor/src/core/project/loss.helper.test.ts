import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { createProjectFile } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { recordToasts } from "../../test/toasts.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/settings.const.ts";
import { DATABASE_NAME, PROJECT_STORAGE_KEY, PROJECTS_STORE } from "../consts/storage.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { hasUnkeptChanges, keepProject } from "./autosave.helper.ts";
import { lookAtStorage, watchStorage } from "./loss.helper.ts";
import { createProject } from "./project.helper.ts";
import { restoreSession } from "./session.helper.ts";



vi.mock("../game/game.helper.ts", () => ({ followGame: vi.fn(async () => {}) }));

let fake: IFakeIndexedDb;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * List the projects the browser keeps
 *
 * @returns Their ids
 */
function kept(): Array<unknown> {
  return Array.from(fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.keys() ?? []);
}

describe("a storage that is cleared while the editor is open", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    ({ toasts, stop } = recordToasts());

    await writeProject("one", createProject(createDocument({ name: "Hud", textdraws: [createTextDraw({ id: "a", name: "A" })] })), 1000);
    await writeProject("two", createProject(createDocument({ name: "Menu" })), 500);
    await writeProject("three", createProject(createDocument({ name: "Radar" })), 400);
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
    await restoreSession();
  });

  afterEach(async () => {
    await keepProject();
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("should keep the project that is open again, with its file and the settings, and say what is gone", async () => {
    useProjectStore.getState().attach(createProjectFile());
    useSettingsStore.getState().setCanvas({ nudge: 4 });
    fake.clear();
    localStorage.clear();
    await lookAtStorage();

    expect(kept()).toEqual(["one"]);
    expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["one"]);
    expect(hasUnkeptChanges()).toBe(false);
    expect((await readTie("one"))[1]?.name).toBe("hud.satd.json");
    expect(localStorage.getItem(PROJECT_STORAGE_KEY)).toBe("\"one\"");
    expect(localStorage.getItem(SETTINGS_STORAGE_KEY)).toContain("\"nudge\":4");
    expect(followGame).toHaveBeenCalledOnce();
    expect(toasts.map(toast => toast.description)).toEqual([
      "The storage of this browser was cleared while SATD was open. Hud is kept again, as it is in this window. This is gone: Menu and Radar.",
    ]);
  });

  it("should name what else was kept, as the game's files", async () => {
    useGameStore.setState({ game: {} as never });
    fake.clear();
    await lookAtStorage();

    expect(toasts[0]?.description).toContain("These are gone: Menu and Radar; the game's files.");
  });

  it("should be looked at once, however many things ask", async () => {
    fake.clear();
    await Promise.all([lookAtStorage(), lookAtStorage()]);

    expect(toasts).toHaveLength(1);
  });

  it("should only take a project out of the list that another window deleted, and say nothing of a storage that is as it was", async () => {
    await lookAtStorage();
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
    await lookAtStorage();

    expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["one", "three"]);
    expect(toasts).toEqual([]);
  });

  it("should not keep a project again that another window has", async () => {
    useProjectStore.getState().leave(EAway.TAKEN);
    fake.clear();
    await lookAtStorage();

    expect(kept()).toEqual([]);
  });

  it("should be looked at as the browser closes the database, until it is no longer followed", async () => {
    const unfollow = watchStorage();

    fake.clear();
    await vi.waitFor(() => expect(toasts).toHaveLength(1));

    unfollow();
    fake.clear();
    await keepProject();

    expect(toasts).toHaveLength(1);
  });

  it("should be tried again as the user comes back to the window, once it did not take the project", async () => {
    const unfollow = watchStorage();

    fake.full = true;
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));
    await keepProject();
    expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);

    fake.full = false;
    window.dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED));

    unfollow();
  });
});
