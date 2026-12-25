import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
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
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { DATABASE_NAME, PENDING_STORAGE_KEY, PROJECT_STORAGE_KEY, PROJECTS_STORE } from "../consts/storage.const.ts";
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
import { hasUnkeptChanges, keepProject } from "./autosave.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { createProject, serializeProject } from "./project.helper.ts";
import { duplicateProject, newProject, openDroppedProject, openLaunchedProject, openProjectFile, removeProject, restoreSession, showProject, startProject, switchProject } from "./session.helper.ts";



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

/**
 * @description
 * Have every file input the editor asks through answer with a file, as the user picking it would
 *
 * @param name - What the file is called
 * @param text - What the file holds
 */
function pick(name: string, text: string): void {
  vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
    Object.defineProperty(this, "files", { value: [new File([text], name)] });
    this.dispatchEvent(new Event("change"));
  });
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

    it("should tie the project to the file it was read from", () => {
      showProject("one", SPEEDOMETER, { name: "speedometer.satd.json", text: "", handle: null });

      expect(useProjectStore.getState().file).toEqual({ name: "speedometer.satd.json", handle: null, mark: readProjectMark() });
    });

    it("should show the project over what it says is behind its TextDraws, and over black when it says nothing", () => {
      const background = { kind: EBackground.CHECKERBOARD, color: 0x112233FF };

      showProject("one", createProject(SPEEDOMETER.document, { background }));

      expect(useViewStore.getState().background).toEqual(background);

      showProject("two", MENU);

      expect(useViewStore.getState().background).toBe(DEFAULT_BACKGROUND);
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

    it("should show a new project when none was open, and leave the kept ones listed", async () => {
      await seed(null);

      expect(shown()).toBe("Untitled");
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

      expect(shown()).toBe("Untitled");
    });
  });

  describe("what the window was last left with", () => {
    const LEFT = createProject(createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "Frame" }), createTextDraw({ id: "b", name: "Needle" }), createTextDraw({ id: "c", name: "Speed" })] }));

    it("should move what was put aside into the database, show it, and let go of it", async () => {
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));

      await seed("one");

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(kept("one")).toMatchObject({ count: 3, updatedAt: 5000 });
      expect(useProjectStore.getState().projects[0]).toMatchObject({ id: "one", count: 3 });
      expect(localStorage.getItem(PENDING_STORAGE_KEY)).toBeNull();
    });

    it("should move aside a project the database never had", async () => {
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify({ record: toProjectRecord("three", LEFT, 5000), since: 0 }));

      await seed("three");

      expect(useProjectStore.getState().id).toBe("three");
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(useProjectStore.getState().projects).toHaveLength(3);
    });

    it("should not move what was put aside over a version the database keeps later than the window that put it aside knew of", async () => {
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 500 }));

      await seed("one");

      expect(kept("one")).toMatchObject({ count: 2, updatedAt: 1000 });
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(localStorage.getItem(PENDING_STORAGE_KEY)).toBeNull();
    });

    it("should not move aside a project the window never knew the browser to keep over one the database keeps", async () => {
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 0 }));

      await seed("one");

      expect(kept("one")).toMatchObject({ count: 2, updatedAt: 1000 });
      expect(localStorage.getItem(PENDING_STORAGE_KEY)).toBeNull();
    });

    it("should move nothing that is not a project that was put aside", async () => {
      localStorage.setItem(PENDING_STORAGE_KEY, "{\"id\":\"one\"}");

      await seed("one");

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);

      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(toProjectRecord("one", LEFT, 5000)));
      await restoreSession();

      expect(kept("one")).toMatchObject({ count: 2, updatedAt: 1000 });
    });

    it("should show what was put aside in a browser whose database keeps nothing, and leave it aside for the next time", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");
      localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));

      await restoreSession();

      expect(shown()).toBe("Speedometer");
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);
      expect(localStorage.getItem(PENDING_STORAGE_KEY)).not.toBeNull();
    });

    it("should leave aside what the database could not take, and open on what it has", async () => {
      await writeProject("one", SPEEDOMETER, 1000);
      localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
      localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));
      fake.full = true;

      await restoreSession();

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(localStorage.getItem(PENDING_STORAGE_KEY)).not.toBeNull();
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

      await switchProject("two");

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

  describe("a project file", () => {
    it("should show the project of the file as a project of its own, tied to the file, and keep it at once", async () => {
      await seed("one");
      pick("menu.satd.json", serializeProject(MENU));

      await openProjectFile();

      const { id, file, projects } = useProjectStore.getState();

      expect(shown()).toBe("Menu");
      expect(id).not.toBe("one");
      expect(id).not.toBe("two");
      expect(file).toMatchObject({ name: "menu.satd.json", handle: null });
      expect(kept(id)).toMatchObject({ name: "Menu", count: 1 });
      expect(projects).toHaveLength(3);
      expect(hasUnkeptChanges()).toBe(false);
      expect(toasts).toEqual([]);
    });

    it("should still have to keep what changes while the browser keeps the project of the file", async () => {
      await seed("one");
      pick("menu.satd.json", serializeProject(MENU));

      fake.onWrite = () => {
        fake.onWrite = null;
        add("late");
      };

      await openProjectFile();

      expect(shown()).toBe("Menu");
      expect(kept(useProjectStore.getState().id)?.count).toBe(1);
      expect(hasUnkeptChanges()).toBe(true);

      await keepProject();

      expect(kept(useProjectStore.getState().id)?.count).toBe(2);
    });

    it("should keep what the browser has yet to keep of the project being left", async () => {
      await seed("one");
      add("c");
      pick("menu.satd.json", serializeProject(MENU));

      await openProjectFile();

      expect(kept("one")?.count).toBe(3);
    });

    it("should refuse a file that is not a project, say what is wrong with it, and change nothing", async () => {
      await seed("one");
      add("c");
      pick("broken.satd.json", JSON.stringify({ version: 1, document: { version: 1, name: "Broken", textdraws: [{ id: "a" }] } }));

      await openProjectFile();

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().id).toBe("one");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(useProjectStore.getState().projects).toHaveLength(2);
      expect(toasts).toMatchObject([{ type: EToastTone.ERROR }]);
      expect(toasts[0]?.description).toContain("broken.satd.json was not opened. The document cannot be read. textdraws[0].name: expected a string");
    });

    it("should refuse a file that is cut short, and one that is something else", async () => {
      await seed("one");
      pick("cut.satd.json", "{\"version\":1,\"docum");
      await openProjectFile();
      pick("settings.json", JSON.stringify({ version: 3, panels: {} }));
      await openProjectFile();

      expect(shown()).toBe("Speedometer");
      expect(toasts.map(toast => toast.description)).toEqual([
        "cut.satd.json was not opened. The project cannot be read. expected a JSON object",
        "settings.json was not opened. The project cannot be read. version: expected 1",
      ]);
    });

    it("should do nothing when the user picks no file", async () => {
      await seed("one");
      vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
        this.dispatchEvent(new Event("cancel"));
      });

      await openProjectFile();

      expect(shown()).toBe("Speedometer");
      expect(toasts).toEqual([]);
    });

    it("should show the project of a file dropped on the window", async () => {
      await seed("one");

      const file = new File([serializeProject(MENU)], "dropped.satd.json");

      await openDroppedProject({ items: [{ kind: "file", getAsFile: () => file }], files: [file] } as unknown as DataTransfer);

      expect(shown()).toBe("Menu");
      expect(useProjectStore.getState().file?.name).toBe("dropped.satd.json");
    });

    it("should change nothing when what was dropped is no file", async () => {
      await seed("one");

      await openDroppedProject({ items: [{ kind: "string", getAsFile: () => null }], files: [] } as unknown as DataTransfer);

      expect(shown()).toBe("Speedometer");
      expect(toasts).toEqual([]);
    });

    it("should show the project of a file the installed editor is launched with, tied to the file and to what writes back to it", async () => {
      await seed("one");

      const handle = { kind: "file", name: "launched.satd.json", getFile: async () => new File([serializeProject(MENU)], "launched.satd.json") } as unknown as FileSystemFileHandle;

      await openLaunchedProject(handle);

      expect(shown()).toBe("Menu");
      expect(useProjectStore.getState().file).toMatchObject({ name: "launched.satd.json", handle });
      expect(kept(useProjectStore.getState().id)).toMatchObject({ name: "Menu", count: 1 });
      expect(useProjectStore.getState().projects).toHaveLength(3);
    });

    it("should refuse a file the editor is launched with that is not a project, and say why one could not be read", async () => {
      await seed("one");

      await openLaunchedProject({ kind: "file", name: "package.json", getFile: async () => new File(["{\"name\":\"satd\"}"], "package.json") } as unknown as FileSystemHandle);
      await openLaunchedProject({ kind: "file", name: "gone.satd.json", getFile: async () => Promise.reject(new Error("The file is gone")) } as unknown as FileSystemHandle);
      await openLaunchedProject({ kind: "directory", name: "huds" } as unknown as FileSystemHandle);

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().projects).toHaveLength(2);
      expect(toasts.map(toast => toast.description)).toEqual([
        "package.json was not opened. The project cannot be read. version: expected 1",
        "The file could not be read. The file is gone",
      ]);
    });

    it("should say that the browser did not keep the project of the file, and show it all the same", async () => {
      await seed("one");
      fake.full = true;
      pick("menu.satd.json", serializeProject(MENU));

      await openProjectFile();

      expect(shown()).toBe("Menu");
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });
    });
  });

  describe("leaving a project whose file is behind", () => {
    beforeEach(async () => {
      await seed("one");
      useProjectStore.getState().attach({ name: "speedometer.satd.json", handle: null, mark: readProjectMark() });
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

    it("should ask before the file of a project is opened over it, and open nothing when the answer is to cancel", async () => {
      pick("menu.satd.json", serializeProject(MENU));

      const opening = openProjectFile();

      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.CANCEL);
      await opening;

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().projects).toHaveLength(2);
    });

    it("should ask before a file the editor is launched with is opened over it, and open nothing when the answer is to cancel", async () => {
      const opening = openLaunchedProject({ kind: "file", name: "launched.satd.json", getFile: async () => new File([serializeProject(MENU)], "launched.satd.json") } as unknown as FileSystemHandle);

      await vi.waitFor(() => expect(useDialogStore.getState().question).toMatchObject({ title: "Save the changes to speedometer.satd.json?" }));
      useDialogStore.getState().answer(EAnswer.CANCEL);
      await opening;

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().file?.name).toBe("speedometer.satd.json");
      expect(useProjectStore.getState().projects).toHaveLength(2);
    });

    it("should leave without asking when the settings have the editor not ask", async () => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });

      await newProject();

      expect(useDialogStore.getState().question).toBeNull();
      expect(shown()).toBe("Untitled");
    });

    it("should leave without asking once the file has the project as it is", async () => {
      useProjectStore.getState().attach({ name: "speedometer.satd.json", handle: null, mark: readProjectMark() });

      await newProject();

      expect(useDialogStore.getState().question).toBeNull();
      expect(shown()).toBe("Untitled");
    });
  });
});
