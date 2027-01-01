import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createProjectFile } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { keepPalettes, SHOP } from "../../test/palettes.ts";
import { knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { addToTab, openTabs, readTabNames } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { DATABASE_NAME, PROJECT_STORAGE_KEY, PROJECTS_STORE } from "../consts/storage.const.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { readKeptPalettes } from "../palette/storage.helper.ts";
import { toPrefabProject } from "../prefab/library.helper.ts";
import { removePrefab } from "../prefab/manage.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { closeTab, reopenTab } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { isHeld, releaseProject } from "../window/hold.helper.ts";
import { deleteInTurn, hasUnkeptChanges, keepProject } from "./autosave.helper.ts";
import { lookAtStorage, watchStorage } from "./loss.helper.ts";
import { removeProject } from "./manage.helper.ts";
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

  it("should keep the project that is open again, with its file, the settings and the palettes, and say what is gone", async () => {
    useProjectStore.getState().attach(createProjectFile());
    useSettingsStore.getState().setCanvas({ nudge: 4 });
    keepPalettes(SHOP);
    fake.clear();
    localStorage.clear();
    sessionStorage.clear();
    await lookAtStorage();

    expect(kept()).toEqual(["one"]);
    expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["one"]);
    expect(hasUnkeptChanges()).toBe(false);
    expect((await readTie("one"))[1]?.name).toBe("hud.satd.json");
    expect(localStorage.getItem(PROJECT_STORAGE_KEY)).toBe("\"one\"");
    expect(sessionStorage.getItem(PROJECT_STORAGE_KEY)).toBe("\"one\"");
    expect(localStorage.getItem(SETTINGS_STORAGE_KEY)).toContain("\"nudge\":4");
    expect(readKeptPalettes()).toEqual([SHOP]);
    expect(followGame).toHaveBeenCalledOnce();
    expect(toasts.map(toast => toast.description)).toEqual([
      "The storage of this browser was cleared while SATD was open. Hud is kept again, as it is in this window. This is gone: the projects Menu and Radar.",
    ]);
  });

  it("should keep every project again the window has read, whichever tab is on, and drop the tab of one it has not", async () => {
    await openTabs("one", "two", "three");
    await goToTab("two");
    fake.clear();
    await lookAtStorage();

    expect(kept().toSorted()).toEqual(["one", "two"]);
    expect(readTabNames()).toEqual(["one", "two"]);
    expect(toasts.map(toast => toast.description)).toEqual([
      "The storage of this browser was cleared while SATD was open. two and one are kept again, as they are in this window. This is gone: the project three.",
    ]);
  });

  it("should keep one again as well whose tab was closed, which is opened again with its history then", async () => {
    await openTabs("one", "two");
    addToTab("b");
    await keepProject();
    await closeTab();
    fake.clear();
    await lookAtStorage();

    expect(toasts.at(-1)?.description).toContain("one and two are kept again, as they are in this window. This is gone: the project Radar.");

    await reopenTab();

    expect(readTabNames()).toEqual(["one", "two"]);
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
  });

  it("should name what else was kept, as the game's files", async () => {
    useGameStore.setState({ game: {} as never });
    fake.clear();
    await lookAtStorage();

    expect(toasts[0]?.description).toContain("This is gone: the projects Menu and Radar; the game's files.");
  });

  it.each([[undefined, true], ["desert", false]])("should name a picture of the user's own behind the project, and none of San Andreas, which comes with the editor (%s)", async (scene, isNamed) => {
    usePictureStore.getState().show({ name: "A picture", width: 1, height: 1, image: {} as CanvasImageSource });
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0xFF, ...(scene === undefined ? {} : { scene }) });
    fake.clear();
    await lookAtStorage();

    expect(toasts[0]?.description.includes("the picture behind the project")).toBe(isNamed);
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

  it.each([["two", removeProject], ["p1", removePrefab]])("should not keep one again that is deleted just as the storage is cleared (%s)", async (id, remove) => {
    let looking: Promise<void> = Promise.resolve();

    useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, deleteProject: false } });
    await openTabs("one", "two");
    await goToTab("two");
    knowPrefabs(makePrefab());
    useProjectStore.getState().keep((await writeProject("p1", toPrefabProject(makePrefab()), 100))[1]!, null);

    fake.onWrite = () => {
      fake.onWrite = null;
      fake.clear();
      looking = lookAtStorage();
    };
    await remove(id);
    await looking;
    await lookAtStorage();

    expect(kept().toSorted()).toEqual(["one", "p1", "two"].filter(other => other !== id));
    expect(useProjectStore.getState().projects.map(project => project.id).toSorted()).toEqual(kept().toSorted());
    expect(toasts.map(toast => toast.description).join(" ")).toContain("Deleted");
  });

  it("should not take a project for one that was cleared that is deleted as the storage is looked at, however far that is", async () => {
    await openTabs("one", "two");
    await goToTab("two");

    for (let moments = 0; moments < 20; moments++) {
      useProjectStore.getState().keep((await writeProject("two", createProject(createDocument({ name: "Menu" })), 500))[1]!, null);

      const deleting = deleteInTurn("two");

      for (let moment = 0; moment < moments; moment++) {
        await Promise.resolve();
      }

      await Promise.all([lookAtStorage(), deleting]);

      expect(kept(), `${moments}`).toEqual(["one", "three"]);
      expect(useProjectStore.getState().projects.map(project => project.id), `${moments}`).toEqual(["one", "three"]);
    }

    expect(toasts).toEqual([]);
  });

  it("should list what a window kept that was closed before it could tell of it, and ask for the list no more than that takes", async () => {
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("odd", { version: 99, id: "odd" });
    await writeProject("four", createProject(createDocument({ name: "Clock" })), 700);
    await lookAtStorage();

    const { projects } = useProjectStore.getState();

    expect(projects.map(({ id }) => id)).toEqual(["one", "four", "two", "three"]);

    await lookAtStorage();
    expect(useProjectStore.getState().projects).toBe(projects);
    expect(toasts).toEqual([]);
  });

  it("should keep a project again that was left to another window once that is gone, with what is shown of it here", async () => {
    useProjectStore.getState().leave(EAway.TAKEN);
    fake.clear();
    await lookAtStorage();

    expect(kept()).toEqual(["one"]);
  });

  it("should not keep a project again that another window has", async () => {
    const locks = new FakeLocks();

    vi.stubGlobal("navigator", { locks });
    releaseProject("one");
    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);
    useProjectStore.getState().leave(EAway.TAKEN);
    fake.clear();
    await lookAtStorage();

    expect(kept()).toEqual([]);
    expect(toasts[0]?.description).toBe("The storage of this browser was cleared while SATD was open. This is gone: the projects Menu and Radar.");
  });

  it("should say nothing of the project another window has, which that window keeps again, or deleted", async () => {
    const locks = new FakeLocks();

    vi.stubGlobal("navigator", { locks });
    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}two`);
    fake.clear();
    await lookAtStorage();

    expect(toasts[0]?.description).toBe("The storage of this browser was cleared while SATD was open. Hud is kept again, as it is in this window. This is gone: the project Radar.");
    expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["one", "two"]);

    releaseProject("one");
    locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);
    useProjectStore.getState().leave(EAway.TAKEN);
    fake.clear();
    await lookAtStorage();

    expect(toasts).toHaveLength(1);
  });

  it("should say so when the browser does not keep the project again", async () => {
    fake.clear();
    fake.full = true;
    await lookAtStorage();

    expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);
    expect(hasUnkeptChanges()).toBe(true);
    expect(toasts.map(toast => toast.description)).toEqual([
      expect.stringContaining("Not saved: the storage of this browser is full."),
      "The storage of this browser was cleared while SATD was open. This is gone: the projects Menu and Radar.",
    ]);
    fake.full = false;
  });

  it("should be tried again the next time with one whose tab was closed, which the browser did not take", async () => {
    await openTabs("one", "two");
    await goToTab("two");
    await closeTab();
    fake.clear();
    fake.full = true;
    await lookAtStorage();
    expect(kept()).toEqual([]);

    await lookAtStorage();
    await lookAtStorage();
    expect(toasts.filter(({ description }) => description === "The storage of this browser was cleared while SATD was open.")).toHaveLength(1);

    fake.full = false;
    await lookAtStorage();
    expect(kept()).toContain("two");

    await reopenTab();
    expect(readTabNames()).toEqual(["one", "two"]);
  });

  it("should be found cleared though other windows have kept as many projects since", async () => {
    const unfollow = watchStorage();

    // The browser is still clearing it as this window looks, and others are sooner after that.
    fake.refused = new DOMException("It is being cleared.", "AbortError");
    fake.clear();
    await lookAtStorage();
    fake.refused = null;

    for (const id of ["x", "y", "z"]) {
      await writeProject(id, createProject(createDocument({ name: id })), 2000);
    }

    window.dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(kept().toSorted()).toEqual(["one", "x", "y", "z"]));
    await vi.waitFor(() => expect(toasts).toHaveLength(1));
    unfollow();
  });

  it("should have one kept again that is missing alone and whose tab was closed, which nobody said to have deleted", async () => {
    await openTabs("one", "two");
    await goToTab("two");
    await closeTab();
    fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
    await lookAtStorage();

    expect(kept()).toContain("two");
  });

  it("should give what is gone with its tab back for other windows, which would take it for one this window has", async () => {
    const locks = new FakeLocks();

    vi.stubGlobal("navigator", { locks });
    await openTabs("one", "two");
    expect(isHeld("two")).toBe(true);

    fake.clear();
    await lookAtStorage();

    expect(readTabNames()).toEqual(["one"]);
    expect(isHeld("two")).toBe(false);
  });

  it("should be looked at in a window nobody looks at too, which can be closed before anyone does", async () => {
    const unfollow = watchStorage();

    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    fake.clear();

    await vi.waitFor(() => expect(kept()).toEqual(["one"]));
    vi.restoreAllMocks();
    unfollow();
  });

  it("should not go on saying that one is saved that was cleared once more before the browser had taken it", async () => {
    const unfollow = watchStorage();

    fake.onWrite = () => {
      fake.onWrite = null;
      fake.full = true;
      fake.clear();
      throw new DOMException("The connection was closed.", "AbortError");
    };
    fake.clear();
    await vi.waitFor(() => expect(fake.full).toBe(true));
    await lookAtStorage();
    fake.full = false;
    window.dispatchEvent(new Event("focus"));

    await vi.waitFor(() => expect(kept()).toContain("one"));
    expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    unfollow();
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
