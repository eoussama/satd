import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IKnownPrefab } from "../types/prefab.type.ts";
import type { IProjectRecord } from "../types/storage.type.ts";

import { canUndo } from "@satd/history";
import { createDocument, createTextDraw } from "@satd/model";
import { EPawnTarget } from "@satd/pawn";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createCustom } from "../../test/custom.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { openTabs, readOnTab, readTabNames } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { FakeChannel, openOtherWindow } from "../../test/windows.ts";
import { DEFAULT_BACKGROUND, NEW_PICTURE_ID } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { DATABASE_NAME, EMPTY_STORAGE_KEY, PENDING_STORAGE_KEY, PENDING_STORAGE_PREFIX, PROJECTS_STORE } from "../consts/storage.const.ts";
import { PROJECT_LOCK_PREFIX, WINDOW_CHANNEL } from "../consts/window.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { toPrefabProject } from "../prefab/library.helper.ts";
import { closeDatabase, openDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { listStorage } from "../storage/storage.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { keepTabs } from "../tabs/record.helper.ts";
import { isUntouched } from "../tabs/show.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { closeChannel } from "../window/channel.helper.ts";
import { releaseProject } from "../window/hold.helper.ts";
import { hasUnkeptChanges, keepProject } from "./autosave.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { createProject, serializeProject } from "./project.helper.ts";
import { restoreSession, showProject, startProject } from "./session.helper.ts";
import { isFileBehind, isFileUnsettled } from "./snapshot.helper.ts";
import { toFileTie } from "./tie.helper.ts";



const SPEEDOMETER = createProject(
  createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "Frame" }), createTextDraw({ id: "b", name: "Needle" })] }),
  { hidden: ["b"], locked: ["a"], screen: { width: 1280, height: 720 }, camera: { x: -40, y: 12, zoom: 2 } },
);

/**
 * @description
 * A picture of San Andreas behind new projects
 */
const DESERT = { ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: "desert" };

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

    it("should start a new project for the server and over the picture the settings say, untouched, so that it gives its tab away", () => {
      useSettingsStore.getState().setEditor({ server: EPawnTarget.SAMP, background: DESERT });
      startProject();

      expect(useExportStore.getState().settings.pawn).toEqual({ ...DEFAULT_PAWN_SETTINGS, target: EPawnTarget.SAMP });
      expect(useViewStore.getState().background).toEqual({ ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: "desert" });
      expect(isUntouched()).toBe(true);
      expect(hasUnkeptChanges()).toBe(false);

      showProject("one", SPEEDOMETER);

      expect(readTabNames()).toEqual(["Speedometer"]);
    });

    it("should show a project that says nothing of its export or its background for open.mp and over black, whatever new ones are", () => {
      useSettingsStore.getState().setEditor({ server: EPawnTarget.SAMP, background: DESERT });
      showProject("one", SPEEDOMETER);

      expect(SPEEDOMETER.editor).toMatchObject({ background: null, export: null });
      expect(useExportStore.getState().settings).toEqual(DEFAULT_EXPORT_SETTINGS);
      expect(useViewStore.getState().background).toEqual(DEFAULT_BACKGROUND);
    });

    it("should leave the project that is open its server and its background as the settings of new ones change", () => {
      startProject();
      useSettingsStore.getState().setEditor({ server: EPawnTarget.SAMP, background: DESERT });

      expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.OPEN_MP);
      expect(useViewStore.getState().background).toEqual(DEFAULT_BACKGROUND);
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

    it("should have the empty project of a browser that keeps nothing be as the settings start one", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");
      useSettingsStore.getState().setEditor({ server: EPawnTarget.SAMP, background: DESERT });

      await restoreSession();

      expect(useExportStore.getState().settings.pawn.target).toBe(EPawnTarget.SAMP);
      expect(useViewStore.getState().background).toMatchObject({ kind: EBackground.PICTURE, scene: "desert" });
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

    it("should give one that was new, and left before the browser had the picture it began with, that picture, and no other one any", async () => {
      const over = createProject(LEFT.document, { background: { kind: EBackground.PICTURE, color: 0xFF } });
      const put = (id: string, picture?: string): void => localStorage.setItem(`${PENDING_STORAGE_PREFIX}${id}`, JSON.stringify({ record: toProjectRecord(id, over, 5000), since: 0, picture }));
      const mark = `${PICTURE.bytes.length} ${PICTURE.name}`;

      await writePicture(NEW_PICTURE_ID, PICTURE);
      await writePicture("own", { ...PICTURE, name: "own.png" });
      put("new", mark);
      put("own", mark);
      // New projects begin with another one by now, and this one came from a file that says it has a picture.
      put("other", "7 other.png");
      put("opened");
      await restoreSession();

      expect(await Promise.all(["new", "own", "other", "opened"].map(async id => (await readPicture(id))[1]?.name))).toEqual([PICTURE.name, "own.png", undefined, undefined]);
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}new`)).toBeNull();
    });

    it("should not move what was put aside over a version the database keeps later, and keep it as a project of its own, over the same picture", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 500 }));

      await writePicture("one", PICTURE);
      await seed("one");

      expect(kept("one")).toMatchObject({ count: 2, updatedAt: 1000 });
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(useProjectStore.getState().projects.map(({ name, count }) => [name, count])).toContainEqual(["Speedometer (recovered)", 3]);
      expect((await readPicture(useProjectStore.getState().projects.find(({ name }) => name === "Speedometer (recovered)")?.id ?? ""))[1]?.name).toBe(PICTURE.name);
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

    it("should let go of a prefab the database has as it is in another version, and keep one it has otherwise as a prefab of its own", async () => {
      const button = makePrefab();
      const put = (prefab: IKnownPrefab): void => localStorage.setItem(`${PENDING_STORAGE_PREFIX}p1`, JSON.stringify({ record: toProjectRecord("p1", toPrefabProject(prefab), 999), since: 500 }));

      await writeProject("p1", toPrefabProject(button), 1000);
      put({ ...button, version: 5000, shaped: 5000 });
      await seed("one");

      expect(toasts).toEqual([]);
      expect(useProjectStore.getState().projects).toHaveLength(3);

      put(revisePrefab(button, "label", { text: "Press" }));
      await restoreSession();

      expect(toasts[0]?.description).toBe("The last changes to Button in a window that was closed were not in the prefab, which another window had gone on with. They are kept as a prefab of their own, Button (recovered).");
      expect(useProjectStore.getState().projects.find(({ name }) => name === "Button (recovered)")).toMatchObject({ id: expect.stringMatching(/^[\da-f]{12}$/), isPrefab: true });
    });

    it("should move what several windows were left with, each to its own project", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 1000 }));
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}two`, JSON.stringify({ record: toProjectRecord("two", createProject(createDocument({ name: "Menu 2" })), 6000), since: 2000 }));

      await seed("one");

      expect(kept("one")?.count).toBe(3);
      expect(kept("two")?.name).toBe("Menu 2");
      expect(listStorage(PENDING_STORAGE_KEY)).toEqual([]);
    });

    it("should tell the other windows of what it moves, which would not list it otherwise, and of what becomes one of its own", async () => {
      closeChannel();
      vi.stubGlobal("BroadcastChannel", FakeChannel);

      const other = openOtherWindow(WINDOW_CHANNEL);

      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", LEFT, 5000), since: 0 }));
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}new`, JSON.stringify({ record: toProjectRecord("new", MENU, 6000), since: 0 }));
      await seed("one");

      await vi.waitFor(() => expect(other.heard).toHaveLength(2));
      expect(other.heard).toEqual(expect.arrayContaining([
        { kind: EWindowMessage.KEPT, summary: expect.objectContaining({ id: "new", name: "Menu", count: 1 }) },
        { kind: EWindowMessage.KEPT, summary: expect.objectContaining({ name: "Speedometer (recovered)", count: 3 }) },
      ]));

      other.close();
      closeChannel();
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

  describe("the tabs the window was left with", () => {
    it("should be there again in their order with the one that was on, and the others read by nobody yet", async () => {
      await openTabs("one", "two", "three");
      await goToTab("two");
      await restoreSession();

      expect(readTabNames()).toEqual(["one", "two", "three"]);
      expect(readOnTab()).toBe("two");
      expect(findWork("one")).toBeNull();
      expect(findWork("three")).toBeNull();
    });

    it("should have an empty project nobody touched on its tab again, and none of a project that is gone", async () => {
      await openTabs("one", "two");
      startProject();
      await goToTab("one");
      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("two");
      await restoreSession();

      expect(readTabNames()).toEqual(["one", "Untitled"]);

      await goToTab(useTabsStore.getState().tabs[1]?.id ?? "");

      expect(shown()).toBe("Untitled");
      expect(toasts).toEqual([]);
    });

    it("should be there beside an empty project the window was to open with, as where the one that was on stops the editor, for that once", async () => {
      await openTabs("one", "two");
      await goToTab("one");
      sessionStorage.setItem(EMPTY_STORAGE_KEY, "true");
      await restoreSession();

      expect(readTabNames()).toEqual(["one", "two", "Untitled"]);
      expect(shown()).toBe("Untitled");
      expect(findWork("two")).toBeNull();
      expect(useProjectStore.getState().away).toBeNull();
      expect(toasts).toEqual([]);

      await goToTab("two");
      await restoreSession();

      expect(readOnTab()).toBe("two");
    });

    it("should be called what their projects are called by now", async () => {
      await openTabs("one", "two");
      await writeProject("two", MENU, 5000);
      await restoreSession();

      expect(readTabNames()).toEqual(["one", "Menu"]);
    });

    it("should be shown from what was put aside in a browser whose database keeps nothing, each that was, and the rest wait for it", async () => {
      await openTabs("one", "two", "three");
      closeDatabase();
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}one`, JSON.stringify({ record: toProjectRecord("one", SPEEDOMETER, 5000), since: 1000 }));
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}two`, JSON.stringify({ record: toProjectRecord("two", MENU, 5000), since: 1000 }));
      await restoreSession();

      expect(readTabNames()).toEqual(["Speedometer", "Menu", "three"]);
      expect(readOnTab()).toBe("one");
      expect(findWork("two")?.document.history.present.state.textdraws).toHaveLength(1);
      expect(findWork("two")?.project.status).toBe(ESaveStatus.FAILED);
      expect(findWork("three")).toBeNull();

      fake.refused = null;

      expect(await goToTab("three")).toBe(true);
    });

    describe("beside another window", () => {
      let locks: FakeLocks;

      beforeEach(() => {
        locks = new FakeLocks();
        vi.stubGlobal("navigator", { locks });
      });

      afterEach(() => {
        ["one", "two", "three"].forEach(releaseProject);
      });

      it("should be the ones no other window has, and the one that was on, which says that another has it", async () => {
        const closes = ["one", "two"].map(id => locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}${id}`));

        await openTabs("one", "two", "three");

        expect(readTabNames()).toEqual(["one", "three"]);
        expect(useProjectStore.getState()).toMatchObject({ id: "one", away: EAway.ELSEWHERE });

        closes.forEach(close => close());
      });

      it("should be those left to another window too, which still say so", async () => {
        await openTabs("one", "two");
        useTabsStore.getState().change("two", { isAway: true });
        keepTabs();
        releaseProject("two");
        await vi.waitFor(() => expect(locks.held).toHaveLength(1));

        const close = locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}two`);

        await restoreSession();

        expect(useTabsStore.getState().tabs).toMatchObject([{ id: "one" }, { id: "two", isAway: true }]);

        close();
      });
    });
  });
});
