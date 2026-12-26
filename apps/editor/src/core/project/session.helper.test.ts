import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { TAnswer } from "../enums/answer.enum.ts";
import type { IProjectRecord } from "../types/storage.type.ts";

import { canUndo } from "@satd/history";
import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createCustom } from "../../test/custom.ts";
import { createProjectFile } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { DATABASE_NAME, PENDING_STORAGE_KEY, PENDING_STORAGE_PREFIX, PROJECT_STORAGE_KEY, PROJECTS_STORE } from "../consts/storage.const.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { closeDatabase, openDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { releaseOthers } from "../window/hold.helper.ts";
import { hasUnkeptChanges, keepProject } from "./autosave.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { createProject, serializeProject } from "./project.helper.ts";
import { duplicateProject, newProject, removeProject, restoreSession, showProject, startProject, switchProject } from "./session.helper.ts";
import { isFileBehind, isFileUnsettled } from "./snapshot.helper.ts";
import { keepTie, toFileTie } from "./tie.helper.ts";



const SPEEDOMETER = createProject(
  createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "Frame" }), createTextDraw({ id: "b", name: "Needle" })] }),
  { hidden: ["b"], locked: ["a"], screen: { width: 1280, height: 720 }, camera: { x: -40, y: 12, zoom: 2 } },
);

const PICTURE = { name: "server.png", type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) };

const MENU = createProject(createDocument({ name: "Menu", textdraws: [createTextDraw({ id: "m", name: "Title" })] }));

let fake: IFakeIndexedDb;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Read the name of the document being edited
 *
 * @returns What the document is called
 */
function shown(): string {
  return useDocumentStore.getState().history.present.state.name;
}

/**
 * @description
 * Read what the browser keeps of a project
 *
 * @param id - The id of the project
 * @returns The record of the project, or nothing when the browser keeps none
 */
function kept(id: string): IProjectRecord | undefined {
  return fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.get(id) as IProjectRecord | undefined;
}

/**
 * @description
 * Add a TextDraw to the store's document, as one step
 *
 * @param id - The id of the TextDraw
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

/**
 * @description
 * Have the browser keep two projects, the menu edited after the speedometer, and open the session on one of them
 *
 * @param open - The id of the project that was open, or null when none was
 * @returns A promise that settles once the session is open
 */
async function seed(open: string | null = "one"): Promise<void> {
  await writeProject("one", SPEEDOMETER, 1000);
  await writeProject("two", MENU, 2000);

  if (open !== null) {
    localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(open));
  }

  await restoreSession();
}

describe("the session of the editor", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 640, height: 448 })));
    ({ toasts, stop } = recordToasts());
  });

  afterEach(async () => {
    await keepProject();
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("showing a project", () => {
    it("should show the document with a history that starts anew, and what is hidden and locked", () => {
      add("old");
      showProject("one", SPEEDOMETER);

      const { history, hidden, locked, selection } = useDocumentStore.getState();

      expect(history.present.state).toBe(SPEEDOMETER.document);
      expect(canUndo(history)).toBe(false);
      expect([...hidden]).toEqual(["b"]);
      expect([...locked]).toEqual(["a"]);
      expect(selection).toEqual([]);
    });

    it("should show the project at its screen, from its camera", () => {
      showProject("one", SPEEDOMETER);

      expect(useViewStore.getState().screen).toEqual({ width: 1280, height: 720 });
      expect(useViewStore.getState().camera).toEqual({ x: -40, y: 12, zoom: 2 });
    });

    it("should lay a project that says no screen out at the one the settings start a project with, and show it whole", () => {
      useSettingsStore.getState().setEditor({ screen: { width: 1024, height: 768 } });
      useViewStore.getState().resizeStage({ x: 0, y: 0, width: 800, height: 600 });
      useViewStore.getState().panBy({ x: 500, y: 500 });
      showProject("two", MENU);

      const { screen, camera } = useViewStore.getState();

      expect(screen).toEqual({ width: 1024, height: 768 });
      expect(camera.x).toBeLessThan(0);
      expect(camera.zoom).toBeLessThan(1);
    });

    it("should be the project being edited, with nothing to keep, and tell the browser which is open", () => {
      showProject("one", SPEEDOMETER);

      expect(useProjectStore.getState().id).toBe("one");
      expect(useProjectStore.getState().kept).toEqual(readProjectMark());
      expect(useProjectStore.getState().file).toBeNull();
      expect(hasUnkeptChanges()).toBe(false);
      expect(localStorage.getItem(PROJECT_STORAGE_KEY)).toBe("\"one\"");
    });

    it("should tie the project to its file, which has it as it is", () => {
      const tie = toFileTie({ name: "speedometer.satd.json", text: serializeProject(SPEEDOMETER), modifiedAt: 1000, handle: null }, SPEEDOMETER);

      showProject("one", SPEEDOMETER, tie);

      expect(useProjectStore.getState().file).toEqual({ ...tie, mark: readProjectMark(), left: null });
      expect(isFileBehind()).toBe(false);
    });

    it("should say from the start that a file is behind that was left so, and ask nothing of it until the project changes", () => {
      showProject("one", SPEEDOMETER, toFileTie({ name: "speedometer.satd.json", text: serializeProject(MENU), modifiedAt: 1000, handle: null }, MENU));

      expect(isFileBehind()).toBe(true);
      expect(isFileUnsettled()).toBe(false);

      add("z");

      expect(isFileUnsettled()).toBe(true);
    });

    it("should show the project over what it says is behind its TextDraws, and over black when it says nothing", () => {
      const background = { kind: EBackground.CHECKERBOARD, color: 0x112233FF };

      showProject("one", createProject(SPEEDOMETER.document, { background }));

      expect(useViewStore.getState().background).toEqual(background);

      showProject("two", MENU);

      expect(useViewStore.getState().background).toBe(DEFAULT_BACKGROUND);
    });

    it("should show the project with the color what a player points at takes in it, and with the usual one when it says none", () => {
      showProject("one", createProject(SPEEDOMETER.document, { hoverColor: 0xFF000080 }));

      expect(useViewStore.getState().hoverColor).toBe(0xFF000080);
      expect(isFileBehind()).toBe(false);

      showProject("two", MENU);

      expect(useViewStore.getState().hoverColor).toBe(DEFAULT_HOVER_COLOR);
    });

    it("should have the custom models of the project, and none of those of the project before", () => {
      showProject("one", createProject(SPEEDOMETER.document, { customs: [createCustom(-2000)] }));
      expect(useCustomStore.getState().customs.map(custom => custom.model)).toEqual([-2000]);

      showProject("two", MENU);
      expect(useCustomStore.getState().customs).toEqual([]);
    });

    it("should export the project as it says, and as every new one is when it says nothing", () => {
      showProject("one", createProject(SPEEDOMETER.document, { export: { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, functions: true } } }));

      expect(useExportStore.getState().settings.pawn.functions).toBe(true);
      expect(hasUnkeptChanges()).toBe(false);

      showProject("two", MENU);

      expect(useExportStore.getState().settings).toBe(DEFAULT_EXPORT_SETTINGS);
    });

    it("should show the picture the browser keeps for a project that is laid over one", async () => {
      await writePicture("one", PICTURE);

      showProject("one", createProject(SPEEDOMETER.document, { background: { kind: EBackground.PICTURE, color: 0 } }));

      await vi.waitFor(() => expect(usePictureStore.getState().picture?.name).toBe("server.png"));
    });

    it("should no longer show the picture of the project that was left", () => {
      usePictureStore.getState().show({ name: "other.png", width: 1, height: 1, image: {} as CanvasImageSource });

      showProject("two", MENU);

      expect(usePictureStore.getState().picture).toBeNull();
    });

    it("should count a project as changed once it shows something else behind its TextDraws", () => {
      showProject("one", SPEEDOMETER);
      useViewStore.getState().setBackground({ kind: EBackground.COLOR, color: 0x112233FF });

      expect(hasUnkeptChanges()).toBe(true);
    });

    it("should start a new project empty, under the default name and an id of its own", () => {
      showProject("one", SPEEDOMETER);
      startProject();

      expect(shown()).toBe("Untitled");
      expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);
      expect(useProjectStore.getState().id).toMatch(/^[0-9a-f]{32}$/);
      expect(useViewStore.getState().screen).toEqual(DEFAULT_EDITOR_SETTINGS.screen);
    });
  });

  describe("opening the session", () => {
    it("should show a new project in a browser that keeps none", async () => {
      await restoreSession();

      expect(shown()).toBe("Untitled");
      expect(useProjectStore.getState().projects).toEqual([]);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
      expect(useProjectStore.getState().kept).not.toBeNull();
    });

    it("should list the projects the browser keeps, and show the one that was open as it was left", async () => {
      await seed("one");

      expect(useProjectStore.getState().projects.map(project => project.name)).toEqual(["Menu", "Speedometer"]);
      expect(useProjectStore.getState().id).toBe("one");
      expect(shown()).toBe("Speedometer");
      expect(useViewStore.getState().camera).toEqual({ x: -40, y: 12, zoom: 2 });
      expect([...useDocumentStore.getState().hidden]).toEqual(["b"]);
      expect(toasts).toEqual([]);
    });

    it("should show the project that was edited last when none is known to have been open, as after the browser broke down", async () => {
      await seed(null);

      expect(shown()).toBe("Menu");
      expect(useProjectStore.getState().id).toBe("two");
      expect(useProjectStore.getState().projects).toHaveLength(2);
    });

    it("should show a new project under the id that was open when the browser never came to keep it", async () => {
      await seed("never-kept");

      expect(useProjectStore.getState().id).toBe("never-kept");
      expect(shown()).toBe("Untitled");
    });

    it("should say so when the project that was open cannot be read, leave it where it is, and show a new one beside it", async () => {
      await openDatabase();
      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("bad", { ...toProjectRecord("bad", SPEEDOMETER, 1000), project: "{\"version\":1,\"docu" });
      localStorage.setItem(PROJECT_STORAGE_KEY, "\"bad\"");

      await restoreSession();

      expect(shown()).toBe("Untitled");
      expect(useProjectStore.getState().id).not.toBe("bad");
      expect(kept("bad")?.project).toBe("{\"version\":1,\"docu");
      expect(toasts).toMatchObject([{ type: EToastTone.ERROR }]);
      expect(toasts[0]?.description).toContain("Speedometer could not be opened.");
    });

    it("should open all the same in a browser that keeps nothing, and say that nothing is kept", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      await restoreSession();

      expect(shown()).toBe("Untitled");
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.UNAVAILABLE });
    });

    it("should not write the empty project it opened with over the one that was open, once a browser that did not answer does", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify("one"));
      closeDatabase();
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");

      await restoreSession();

      expect(shown()).toBe("Untitled");
      expect(useProjectStore.getState().id).toBe("one");

      fake.refused = null;
      add("z");
      await keepProject();

      expect(kept("one")).toEqual(toProjectRecord("one", SPEEDOMETER, 1000));
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.ELSEWHERE });
    });

    it("should take what the browser kept in place of an id for no project", async () => {
      localStorage.setItem(PROJECT_STORAGE_KEY, "{\"id\":7}");

      await seed(null);

      expect(shown()).toBe("Menu");
    });
  });

  describe("what the window was last left with", () => {
    const LEFT = createProject(createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "Frame" }), createTextDraw({ id: "b", name: "Needle" }), createTextDraw({ id: "c", name: "Speed" })] }));

    it("should move what was put aside into the database, show it, and let go of it", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));

      await seed("one");

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(kept("one")).toMatchObject({ count: 3, updatedAt: 5000 });
      expect(useProjectStore.getState().projects[0]).toMatchObject({ id: "one", count: 3 });
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).toBeNull();
    });

    it("should move what an editor put aside that kept one project aside at a time", async () => {
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));

      await seed("one");

      expect(kept("one")).toMatchObject({ count: 3, updatedAt: 5000 });
      expect(localStorage.getItem(PENDING_STORAGE_KEY)).toBeNull();
    });

    it("should move aside a project the database never had", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("three", LEFT, 5000), since: 0 }));

      await seed("three");

      expect(useProjectStore.getState().id).toBe("three");
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(useProjectStore.getState().projects).toHaveLength(3);
    });

    it("should not move what was put aside over a version the database keeps later, and keep it as a project of its own", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 500 }));

      await seed("one");

      expect(kept("one")).toMatchObject({ count: 2, updatedAt: 1000 });
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(useProjectStore.getState().projects.map(({ name, count }) => [name, count])).toContainEqual(["Speedometer (recovered)", 3]);
      expect(toasts[0]?.description).toContain("They are kept as a project of their own, Speedometer (recovered).");
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).toBeNull();
    });

    it("should let go without a word of what the database has as it is, as when the window was gone before it heard so", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", SPEEDOMETER, 999), since: 500 }));

      await seed("one");

      expect(useProjectStore.getState().projects).toHaveLength(2);
      expect(toasts).toEqual([]);
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).toBeNull();
    });

    it("should move what several windows were left with, each to its own project", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}two`, JSON.stringify({ record: toProjectRecord("two", createProject(createDocument({ name: "Menu 2" })), 6000), since: 2000 }));

      await seed("one");

      expect(kept("one")?.count).toBe(3);
      expect(kept("two")?.name).toBe("Menu 2");
      expect(localStorage).toHaveLength(1);
    });

    it("should not move aside a project the window never knew the browser to keep over one the database keeps", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 0 }));

      await seed("one");

      expect(kept("one")).toMatchObject({ count: 2, updatedAt: 1000 });
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).toBeNull();
    });

    it("should move nothing this build cannot read as a project that was put aside, and leave it where it is", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, "{\"id\":\"one\"}");

      await seed("one");

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);

      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify(toProjectRecord("one", LEFT, 5000)));
      await restoreSession();

      expect(kept("one")).toMatchObject({ count: 2, updatedAt: 1000 });
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).not.toBeNull();
    });

    it("should show what was put aside in a browser whose database keeps nothing, and leave it aside for the next time", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");
      localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));

      await restoreSession();

      expect(shown()).toBe("Speedometer");
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).not.toBeNull();
    });

    it("should leave aside what the database could not take, and open on what it has", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));
      fake.full = true;

      await restoreSession();

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).not.toBeNull();
    });
  });

  describe("a new project", () => {
    it("should keep what the browser has yet to keep of the project being left, and show a new one", async () => {
      await seed("one");
      add("c");

      await newProject();

      expect(kept("one")?.count).toBe(3);
      expect(shown()).toBe("Untitled");
      expect(useProjectStore.getState().id).not.toBe("one");
      expect(useProjectStore.getState().projects).toHaveLength(2);
    });
  });

  describe("another project", () => {
    it("should keep the project being left and show the other, as it was left", async () => {
      await seed("one");
      add("c");

      await switchProject("two");

      expect(kept("one")?.count).toBe(3);
      expect(shown()).toBe("Menu");
      expect(useProjectStore.getState().id).toBe("two");
      expect(localStorage.getItem(PROJECT_STORAGE_KEY)).toBe("\"two\"");
    });

    it("should keep the two projects apart", async () => {
      await seed("one");
      await switchProject("two");
      add("x");
      await switchProject("one");

      expect(shown()).toBe("Speedometer");
      expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["a", "b"]);

      await switchProject("two");

      expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["m", "x"]);
    });

    it("should show the other as another window kept it since it was listed, and go on keeping it from there", async () => {
      await seed("one");
      await writeProject("two", createProject(createDocument({ name: "Menu", textdraws: [createTextDraw({ id: "m", name: "Title" }), createTextDraw({ id: "n", name: "Footer" })] })), 7000);

      await switchProject("two");

      expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["m", "n"]);
      expect(useProjectStore.getState().projects.find(project => project.id === "two")).toMatchObject({ count: 2, updatedAt: 7000 });

      add("x");
      await keepProject();

      expect(kept("two")?.count).toBe(3);
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.SAVED, failure: null });
    });

    it("should no longer say of the other what was said of the saving of the project that was left", async () => {
      await seed("one");
      fake.full = true;
      add("c");
      await keepProject();

      expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);

      const leaving = switchProject("two");

      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);
      await leaving;

      expect(shown()).toBe("Menu");
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.SAVED, failure: null });
    });

    it("should do nothing for the project that is open, and for one the browser does not list", async () => {
      await seed("one");
      add("c");

      await switchProject("one");
      await switchProject("missing");

      expect(shown()).toBe("Speedometer");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
    });

    it("should stay on the project being edited when the other cannot be read, and say so", async () => {
      await seed("one");
      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("two", { ...toProjectRecord("two", MENU, 2000), project: "not a project" });

      await switchProject("two");

      expect(shown()).toBe("Speedometer");
      expect(toasts[0]?.description).toContain("Menu could not be opened.");
    });

    it("should take a project that is gone out of the list, and say so", async () => {
      await seed("one");
      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");

      await switchProject("two");

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["one"]);
      expect(toasts[0]?.description).toBe("Menu could not be opened. This browser no longer keeps it.");
    });
  });

  describe("a copy of the project", () => {
    it("should keep a copy under the name followed by copy, show it and say so", async () => {
      await seed("one");
      add("c");

      await duplicateProject();

      const { id, projects } = useProjectStore.getState();

      expect(shown()).toBe("Speedometer copy");
      expect(id).not.toBe("one");
      expect(kept(id)).toMatchObject({ name: "Speedometer copy", count: 3 });
      expect(kept("one")).toMatchObject({ name: "Speedometer", count: 3 });
      expect(projects.map(project => project.name)).toContain("Speedometer copy");
      expect(toasts.map(toast => toast.description)).toEqual(["Duplicated as Speedometer copy"]);
    });

    it("should leave the copy and the project it was made of apart", async () => {
      await seed("one");
      await duplicateProject();
      add("only-in-copy");
      await keepProject();

      expect(kept("one")?.count).toBe(2);
      expect(kept(useProjectStore.getState().id)?.count).toBe(3);
    });

    it("should lay the copy over a copy of the picture the project is laid over", async () => {
      await seed("one");
      await writePicture("one", PICTURE);

      await duplicateProject();

      expect((await readPicture(useProjectStore.getState().id))[1]).toEqual(PICTURE);
      expect((await readPicture("one"))[1]).toEqual(PICTURE);
    });

    it("should stay on the project being edited when the copy cannot be kept, and say so", async () => {
      await seed("one");
      fake.full = true;

      await duplicateProject();

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().id).toBe("one");
      expect(toasts).toMatchObject([{ type: EToastTone.ERROR }]);
      expect(toasts[0]?.description).toContain("Speedometer could not be duplicated.");
    });
  });

  describe("deleting the project", () => {
    // Most of these are about what a deletion does, so they have the editor not ask first.
    beforeEach(() => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.DELETE_PROJECT]: false } });
    });

    it("should take the project out of the browser and show the one edited last before it", async () => {
      await seed("one");

      await removeProject();

      expect(kept("one")).toBeUndefined();
      expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["two"]);
      expect(shown()).toBe("Menu");
      expect(toasts.map(toast => toast.description)).toEqual(["Deleted Speedometer"]);
    });

    it("should show a new project when it was the only one", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
      await restoreSession();

      await removeProject();

      expect(shown()).toBe("Untitled");
      expect(useProjectStore.getState().projects).toEqual([]);
    });

    it("should bring the project back as it was when the toast is taken up on it", async () => {
      await seed("one");
      add("c");

      await removeProject();
      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(shown()).toBe("Speedometer"));

      expect(toasts[0]?.actionProps?.children).toBe("Undo");
      expect(useProjectStore.getState().id).toBe("one");
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(kept("one")?.count).toBe(3);
      expect(useProjectStore.getState().projects.map(project => project.id).toSorted()).toEqual(["one", "two"]);
    });

    it("should take the picture the project was laid over out of the browser with it, and bring it back with it", async () => {
      await seed("one");
      await writePicture("one", PICTURE);

      await removeProject();

      expect((await readPicture("one"))[1]).toBeNull();

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(shown()).toBe("Speedometer"));

      expect((await readPicture("one"))[1]).toEqual(PICTURE);
    });

    it("should let go of what tied the project to its file, and tie the two again as it is brought back", async () => {
      const tie = toFileTie({ name: "speedometer.satd.json", text: "", modifiedAt: 1000, handle: null }, SPEEDOMETER);

      await writeProject("one", SPEEDOMETER, 1000);
      await keepTie("one", tie);
      await seed("one");

      expect(useProjectStore.getState().file?.name).toBe("speedometer.satd.json");

      await removeProject();

      expect(await readTie("one")).toEqual([null, null]);
      expect(useProjectStore.getState().file).toBeNull();

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(async () => expect(await readTie("one")).toEqual([null, tie]));

      expect(useProjectStore.getState().file?.name).toBe("speedometer.satd.json");
    });

    it("should bring the project back beside the one that was opened from its file meanwhile, and write over nothing of that", async () => {
      const again = createProject(createDocument({ name: "Speedometer", textdraws: Array.from({ length: 5 }, (_, index) => createTextDraw({ id: `${index}`, name: `Part${index}` })) }));

      await seed("one");
      await writePicture("one", PICTURE);
      await removeProject();
      await writeProject("one", again, Date.now());

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(toasts).toHaveLength(2));

      const recovered = useProjectStore.getState().projects.find(project => project.name === "Speedometer (recovered)");

      expect(toasts[1]).toMatchObject({ description: "Speedometer was opened again or changed meanwhile, and stays as it is now. What you brought back is a project of its own, Speedometer (recovered). It is under Open recent in the document menu.", type: EToastTone.ERROR });
      expect(kept("one")?.count).toBe(5);
      expect(recovered?.count).toBe(2);
      expect((await readPicture(recovered?.id ?? ""))[1]).toEqual(PICTURE);
      expect(shown()).toBe("Menu");
    });

    it("should bring the project back beside one another window has by now", async () => {
      const locks = new FakeLocks();

      vi.stubGlobal("navigator", { locks });
      await seed("one");
      await removeProject();
      locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(toasts[1]?.description).toContain("Speedometer was opened again or changed meanwhile"));

      expect(kept("one")).toBeUndefined();
      expect(shown()).toBe("Menu");
      releaseOthers("");
    });

    it("should say that the browser does not keep the project it brought back, when it does not, and have all of it to keep", async () => {
      await seed("one");
      await removeProject();
      fake.full = true;

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(shown()).toBe("Speedometer"));

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });
      expect(hasUnkeptChanges()).toBe(true);
    });

    it.each([
      ["back among the projects", false, "Speedometer is back among your projects. It is under Open recent in the document menu."],
      ["not back, in a browser that did not take it", true, "Speedometer is not back yet. The storage of this browser is full. Make room under Game files in the settings."],
    ])("should say that the project is %s when the user stays with the one that is open", async (_, full, said) => {
      await seed("one");
      await removeProject();
      add("n");
      await keepProject();
      fake.full = full;
      useProjectStore.getState().attach(createProjectFile({ mark: { ...readProjectMark(), document: SPEEDOMETER.document } }));

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.CANCEL);
      await vi.waitFor(() => expect(toasts.at(-1)?.description).toBe(said));

      expect(shown()).toBe("Menu");
      expect(kept("one")?.count).toBe(full ? undefined : 2);
    });

    it("should not write the project back once it is gone, whatever was waiting to be kept", async () => {
      await seed("one");
      add("c");

      await removeProject();
      await keepProject();

      expect(kept("one")).toBeUndefined();
    });

    it("should ask first unless the settings have the editor not ask, and delete nothing when the answer is no", async () => {
      useSettingsStore.getState().setEditor({ confirmations: DEFAULT_EDITOR_SETTINGS.confirmations });
      await seed("one");

      const removing = removeProject();

      expect(useDialogStore.getState().question).toMatchObject({ title: "Delete Speedometer?", confirm: "Delete", destructive: true });

      useDialogStore.getState().answer(EAnswer.CANCEL);
      await removing;

      expect(kept("one")).toBeDefined();
      expect(shown()).toBe("Speedometer");
      expect(toasts).toEqual([]);
    });

    it("should say before what goes with the project that no file holds", async () => {
      useSettingsStore.getState().setEditor({ confirmations: DEFAULT_EDITOR_SETTINGS.confirmations });
      await seed("one");

      for (const [kind, customs, said] of [
        [EBackground.BLACK, [], "The project is taken out of this browser. A file it was saved to stays where it is."],
        [EBackground.PICTURE, [], "stays where it is. The picture behind it is in no such file, and goes with the project."],
        [EBackground.BLACK, [createCustom(-2000)], "stays where it is. The files of its custom models are in no such file, and go with the project."],
        [EBackground.PICTURE, [createCustom(-2000)], "stays where it is. The picture behind it and the files of its custom models are in no such file, and go with the project."],
      ] as const) {
        useViewStore.getState().setBackground({ ...DEFAULT_BACKGROUND, kind });
        useCustomStore.setState({ customs });

        const removing = removeProject();

        expect(useDialogStore.getState().question?.message.endsWith(said)).toBe(true);

        useDialogStore.getState().answer(EAnswer.CANCEL);
        await removing;
      }
    });

    it("should stay on the project when the browser cannot delete it, go on keeping it, and say so", async () => {
      await seed("one");
      fake.full = true;

      await removeProject();

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().kept).not.toBeNull();
      expect(toasts[0]?.description).toContain("Speedometer could not be deleted.");
    });

    it("should say nothing of a new project nobody changed, which has nothing to bring back", async () => {
      await restoreSession();

      await removeProject();

      expect(shown()).toBe("Untitled");
      expect(toasts).toEqual([]);
    });

    it("should offer to bring back a project the browser never kept, when it has something in it", async () => {
      fake.full = true;
      await restoreSession();
      add("a");

      const { id } = useProjectStore.getState();

      await removeProject();

      expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);

      toasts.at(-1)?.actionProps?.onClick();
      await vi.waitFor(() => expect(useProjectStore.getState().id).toBe(id));

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
    });
  });

  describe("leaving a project whose file is behind", () => {
    beforeEach(async () => {
      await seed("one");
      useProjectStore.getState().attach(createProjectFile({ name: "speedometer.satd.json" }));
      add("c");
    });

    it("should ask whether to save the file first, and stay when the answer is to cancel", async () => {
      const leaving = newProject();

      await vi.waitFor(() => expect(useDialogStore.getState().question).toMatchObject({ title: "Save the changes to speedometer.satd.json?", confirm: "Save", alternative: "Don't save" }));

      useDialogStore.getState().answer(EAnswer.CANCEL);
      await leaving;

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().id).toBe("one");
    });

    it("should leave without saving the file when that is the answer, with the project kept in the browser", async () => {
      const leaving = switchProject("two");

      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);
      await leaving;

      expect(shown()).toBe("Menu");
      expect(kept("one")?.count).toBe(3);
    });

    it("should save the file and then leave when that is the answer", async () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");

      const leaving = duplicateProject();

      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await leaving;

      expect(click).toHaveBeenCalledOnce();
      expect(shown()).toBe("Speedometer copy");
    });

    it("should leave without asking when the settings have the editor not ask", async () => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });

      await newProject();

      expect(useDialogStore.getState().question).toBeNull();
      expect(shown()).toBe("Untitled");
    });

    it("should leave without asking once the file has the project as it is", async () => {
      useProjectStore.getState().attach(createProjectFile({ name: "speedometer.satd.json" }));

      await newProject();

      expect(useDialogStore.getState().question).toBeNull();
      expect(shown()).toBe("Untitled");
    });
  });

  describe("leaving a project the browser could not keep", () => {
    beforeEach(async () => {
      await seed("one");
      vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
      fake.full = true;
      add("c");
    });

    /**
     * @description
     * Wait for the question whether to save the project to a file first, and answer it
     *
     * @param answer - The answer
     * @returns A promise that settles once it was asked and answered
     */
    async function answer(answer: TAnswer): Promise<void> {
      await vi.waitFor(() => expect(useDialogStore.getState().question).toMatchObject({ title: "Save Speedometer to a file first?", confirm: "Save to a file", alternative: "Leave without them" }));
      useDialogStore.getState().answer(answer);
    }

    it("should ask before its changes are lost, and stay on it with them when the answer is to cancel", async () => {
      for (const leave of [newProject, async () => switchProject("two"), duplicateProject]) {
        const leaving = leave();

        await answer(EAnswer.CANCEL);
        await leaving;

        expect(useProjectStore.getState().id).toBe("one");
        expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      }
    });

    it("should ask even when the settings have the editor not ask about files, whose answer the browser keeps the project by", async () => {
      useProjectStore.getState().attach(createProjectFile({ name: "speedometer.satd.json", mark: { ...readProjectMark(), document: MENU.document } }));
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });

      const leaving = newProject();

      await answer(EAnswer.CANCEL);
      await leaving;

      expect(shown()).toBe("Speedometer");
    });

    it("should leave once a file has the changes, or the user chose to go without them", async () => {
      const saving = newProject();

      await answer(EAnswer.CONFIRM);
      await saving;

      expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce();
      expect(shown()).toBe("Untitled");

      add("d");

      const leaving = switchProject("two");

      await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Save Untitled to a file first?"));
      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);
      await leaving;

      expect(shown()).toBe("Menu");
    });

    it("should ask nothing once a file has the project as it is", async () => {
      useProjectStore.getState().attach(createProjectFile());

      await newProject();

      expect(useDialogStore.getState().question).toBeNull();
      expect(shown()).toBe("Untitled");
    });
  });
});
