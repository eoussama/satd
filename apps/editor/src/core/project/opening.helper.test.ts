import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IVersionQuestion } from "../types/question.type.ts";
import type { IProjectRecord } from "../types/storage.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createProjectFile, FakeFileHandle } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../consts/storage.const.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { releaseProject } from "../window/hold.helper.ts";
import { hasUnkeptChanges, keepProject } from "./autosave.helper.ts";
import { openFiles } from "./batch.helper.ts";
import { serializeFile } from "./content.helper.ts";
import { saveProjectFile } from "./file.helper.ts";
import { openLaunchedFiles, openProjectFile } from "./handed.helper.ts";
import { switchProject } from "./manage.helper.ts";
import { createProject, serializeProject } from "./project.helper.ts";
import { restoreSession, startProject } from "./session.helper.ts";
import { isFileBehind } from "./snapshot.helper.ts";



const SPEEDOMETER = createProject(
  createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "Frame" }), createTextDraw({ id: "b", name: "Needle" })] }),
  { hidden: ["b"], locked: ["a"], screen: { width: 1280, height: 720 }, camera: { x: -40, y: 12, zoom: 2 } },
);

const MENU = createProject(createDocument({ name: "Menu", textdraws: [createTextDraw({ id: "m", name: "Title" })] }));

const RADAR = createProject(createDocument({ name: "Radar", textdraws: [createTextDraw({ id: "r", name: "Dot" })] }));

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
 * Count the TextDraws of the document being edited
 *
 * @returns How many it has
 */
function count(): number {
  return useDocumentStore.getState().history.present.state.textdraws.length;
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
 * Have the browser keep two projects, the menu edited after the speedometer, and open the session on the speedometer
 *
 * @returns A promise that settles once the session is open
 */
async function seed(): Promise<void> {
  await writeProject("one", SPEEDOMETER, 1000);
  await writeProject("two", MENU, 2000);
  localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify("one"));
  await restoreSession();
}

/**
 * @description
 * Wait for the editor to ask something
 *
 * @returns A promise that settles with the title of what it asks
 */
async function asked(): Promise<string> {
  return vi.waitFor(() => {
    const { question } = useDialogStore.getState();

    expect(question).not.toBeNull();

    return question?.title ?? "";
  });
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

describe("opening a project file", () => {
  beforeEach(() => {
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    ({ toasts, stop } = recordToasts());
  });

  afterEach(async () => {
    await keepProject();
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("of a project this browser does not have", () => {
    it("should show the project of the file as a project of its own, tied to the file, and keep it at once", async () => {
      await seed();
      pick("radar.satd.json", serializeProject(RADAR));

      await openProjectFile();

      const { id, file, projects } = useProjectStore.getState();

      expect(shown()).toBe("Radar");
      expect(id).not.toBe("one");
      expect(id).not.toBe("two");
      expect(file).toMatchObject({ name: "radar.satd.json", handle: null });
      expect(kept(id)).toMatchObject({ name: "Radar", count: 1 });
      expect(projects).toHaveLength(3);
      expect(hasUnkeptChanges()).toBe(false);
      expect(toasts).toEqual([]);
    });

    it("should call none of the functions its script did until the user says so, and tell of them", async () => {
      const read = { m: { setters: [], arguments: { text: { source: "GetTitle(playerid)", value: "" } } } };

      pick("menu.satd.json", serializeProject(createProject(MENU.document, { export: { ...DEFAULT_EXPORT_SETTINGS, read } })));
      await openProjectFile();

      expect(useExportStore.getState().settings).toMatchObject({ pawn: { keepsArguments: false }, read });
      expect(toasts.map(({ description }) => description)).toEqual(["Menu has values that need code of its script to run: GetTitle. An export writes them as plain values until you turn on Computed values there."]);
    });

    it("should declare the variables of a file that says not to, and tell where that is changed", async () => {
      pick("menu.satd.json", serializeProject(createProject(MENU.document, { export: { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, declarations: false } } })));
      await openProjectFile();

      expect(useExportStore.getState().settings.pawn.declarations).toBe(true);
      expect(toasts.map(({ description }) => description)).toEqual(["An export of Menu declares its variables, though the file says not to. Turn Declarations off there if your script has them already."]);
    });

    it("should still have to keep what changes while the browser keeps the project of the file", async () => {
      await seed();
      pick("radar.satd.json", serializeProject(RADAR));

      fake.onWrite = () => {
        fake.onWrite = null;
        add("late");
      };

      await openProjectFile();

      expect(shown()).toBe("Radar");
      expect(kept(useProjectStore.getState().id)?.count).toBe(1);
      expect(hasUnkeptChanges()).toBe(true);

      await keepProject();

      expect(kept(useProjectStore.getState().id)?.count).toBe(2);
    });

    it("should be on a tab of its own, with the one that was on still open, and asked about nothing", async () => {
      await seed();
      useProjectStore.getState().attach(createProjectFile({ name: "speedometer.satd.json" }));
      add("c");
      pick("radar.satd.json", serializeProject(RADAR));
      await openProjectFile();

      expect(useTabsStore.getState().tabs.map(tab => tab.name)).toEqual(["Speedometer", "Radar"]);
      expect(findWork("one")?.document.history.past).toHaveLength(1);
      expect(useDialogStore.getState().question).toBeNull();
    });

    it("should refuse a file that is not a project, say what is wrong with it, and change nothing", async () => {
      await seed();
      add("c");
      pick("broken.satd.json", JSON.stringify({ version: 1, document: { version: 1, name: "Broken", textdraws: [{ id: "a" }] } }));

      await openProjectFile();

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().id).toBe("one");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(useProjectStore.getState().projects).toHaveLength(2);
      expect(toasts).toMatchObject([{ type: EToastTone.ERROR }]);
      expect(toasts[0]?.description).toContain("broken.satd.json was not opened. A part of it is not as SATD writes it (textdraws[0].name: expected a string");
    });

    it("should refuse a file that is cut short, and one that is something else", async () => {
      await seed();
      pick("cut.satd.json", "{\"version\":1,\"docum");
      await openProjectFile();
      pick("settings.json", JSON.stringify({ version: 3, panels: {} }));
      await openProjectFile();

      expect(shown()).toBe("Speedometer");
      expect(toasts.map(toast => toast.description)).toEqual([
        "cut.satd.json was not opened. There is no SATD project in it, or a part of it is missing.",
        "settings.json was not opened. There is no SATD project in it, or a part of it is missing.",
      ]);
    });

    it("should do nothing when the user picks no file", async () => {
      await seed();
      vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
        this.dispatchEvent(new Event("cancel"));
      });

      await openProjectFile();

      expect(shown()).toBe("Speedometer");
      expect(toasts).toEqual([]);
    });

    it("should show the project of a file dropped on the window", async () => {
      await seed();

      const file = new File([serializeProject(RADAR)], "dropped.satd.json");

      await openFiles([{ file, handle: null }]);

      expect(shown()).toBe("Radar");
      expect(useProjectStore.getState().file?.name).toBe("dropped.satd.json");
    });

    it("should show the project of a file the installed editor is launched with, tied to the file and to what writes back to it", async () => {
      await seed();

      const handle = { kind: "file", name: "launched.satd.json", getFile: async () => new File([serializeProject(RADAR)], "launched.satd.json") } as unknown as FileSystemFileHandle;

      await openLaunchedFiles([handle]);

      expect(shown()).toBe("Radar");
      expect(useProjectStore.getState().file).toMatchObject({ name: "launched.satd.json", handle });
      expect(kept(useProjectStore.getState().id)).toMatchObject({ name: "Radar", count: 1 });
      expect(useProjectStore.getState().projects).toHaveLength(3);
    });

    it("should refuse a file the editor is launched with that is not a project, and say why one could not be read", async () => {
      await seed();

      await openLaunchedFiles([{ kind: "file", name: "package.json", getFile: async () => new File(["{\"name\":\"satd\"}"], "package.json") } as unknown as FileSystemHandle]);
      await openLaunchedFiles([{ kind: "file", name: "gone.satd.json", getFile: async () => Promise.reject(new Error("The file is gone")) } as unknown as FileSystemHandle]);
      await openLaunchedFiles([{ kind: "directory", name: "huds" } as unknown as FileSystemHandle]);

      expect(shown()).toBe("Speedometer");
      expect(useProjectStore.getState().projects).toHaveLength(2);
      expect(toasts.map(toast => toast.description)).toEqual([
        "package.json was not opened. There is no SATD project in it, or a part of it is missing.",
        "gone.satd.json could not be read. The file is gone",
      ]);
    });

    it("should say that the browser did not keep the project of the file, and show it all the same", async () => {
      await seed();
      fake.full = true;
      pick("radar.satd.json", serializeProject(RADAR));

      await openProjectFile();

      expect(shown()).toBe("Radar");
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });
      expect(toasts.map(toast => toast.description)).toEqual(["Radar. Not saved: the storage of this browser is full. The project is in its file, and nowhere else: save to the file again after you change something."]);

      // It is kept once there is room, with nothing changed.
      fake.full = false;
      await keepProject();

      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
      expect(useProjectStore.getState().projects).toHaveLength(3);
    });
  });

  describe("of a project this browser has", () => {
    it("should go back to the project the file is tied to, and add none", async () => {
      const file = new FakeFileHandle("radar.satd.json", serializeProject(RADAR));

      await seed();
      await openLaunchedFiles([file.asHandle()]);

      const { id } = useProjectStore.getState();

      await switchProject("one");
      await openLaunchedFiles([file.asHandle()]);

      expect(shown()).toBe("Radar");
      expect(useProjectStore.getState().id).toBe(id);
      expect(useProjectStore.getState().projects).toHaveLength(3);
      expect(useDialogStore.getState().question).toBeNull();
      expect(toasts).toEqual([]);
    });

    it("should go on writing back to the file of the project when the same file comes without the way back to it", async () => {
      const file = new FakeFileHandle("radar.satd.json", serializeFile(RADAR, "radar"));

      await seed();
      await openLaunchedFiles([file.asHandle()]);
      pick("radar.satd.json", file.text);
      await openProjectFile();

      expect(useProjectStore.getState().file?.handle).toBe(file);
      expect((await readTie("radar"))[1]?.handle).not.toBeNull();

      pick("copy.satd.json", file.text);
      await openProjectFile();

      expect(useProjectStore.getState().file).toMatchObject({ name: "copy.satd.json", handle: null });
    });

    it("should say that the project is open already when it is the one being edited, and leave its history alone", async () => {
      const file = new FakeFileHandle("radar.satd.json", serializeProject(RADAR));

      await seed();
      await openLaunchedFiles([file.asHandle()]);
      add("x");
      useDocumentStore.getState().undo();
      await openLaunchedFiles([file.asHandle()]);

      expect(useProjectStore.getState().projects).toHaveLength(3);
      expect(useDocumentStore.getState().history.future).toHaveLength(1);
      expect(toasts.map(toast => toast.description)).toEqual(["Radar is open already, just as radar.satd.json has it"]);
    });

    it("should know the file again after the editor was closed, as the browser keeps the way back to it", async () => {
      const file = new FakeFileHandle("radar.satd.json", serializeProject(RADAR));

      await seed();
      await openLaunchedFiles([file.asHandle()]);

      const { id } = useProjectStore.getState();

      await restoreSession();

      expect(useProjectStore.getState()).toMatchObject({ id, file: { name: "radar.satd.json", handle: file } });
      expect(isFileBehind()).toBe(false);

      await switchProject("one");
      await openLaunchedFiles([file.asHandle()]);

      expect(useProjectStore.getState().id).toBe(id);
      expect(useProjectStore.getState().projects).toHaveLength(3);
    });

    it("should know a file by the id it says where the browser gives no way back to it", async () => {
      await seed();
      pick("speedometer.satd.json", serializeFile(SPEEDOMETER, "one"));
      await openProjectFile();

      expect(useProjectStore.getState().id).toBe("one");
      expect(useProjectStore.getState().projects).toHaveLength(2);
      expect(useProjectStore.getState().file?.name).toBe("speedometer.satd.json");
      expect(await readTie("one")).toMatchObject([null, { name: "speedometer.satd.json" }]);
    });

    it("should know a file that says no id by what it holds, wherever it is looked at from", async () => {
      await seed();
      pick("menu.satd.json", serializeProject({ ...MENU, editor: { ...MENU.editor, camera: { x: 5, y: 5, zoom: 3 } } }));
      await openProjectFile();

      expect(useProjectStore.getState().id).toBe("two");
      expect(useProjectStore.getState().projects).toHaveLength(2);
    });

    it("should open a file under the id it says when no project has that, so that a later version of it is known", async () => {
      await seed();
      pick("radar.satd.json", serializeFile(RADAR, "from-a-friend"));
      await openProjectFile();

      expect(useProjectStore.getState().id).toBe("from-a-friend");
      expect(kept("from-a-friend")?.name).toBe("Radar");
    });

    it("should leave a project this version cannot read as it is, and open its file as another", async () => {
      await writeProject("newer", RADAR, 1000);

      const newer = { ...kept("newer"), project: serializeProject(RADAR).replace("\"version\": 1", "\"version\": 2") };

      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("newer", newer);
      await seed();

      pick("radar.satd.json", serializeFile(RADAR, "newer"));
      await openProjectFile();

      expect(shown()).toBe("Radar");
      expect(useProjectStore.getState().id).not.toBe("newer");
      expect(kept("newer")).toEqual(newer);

      await openLaunchedFiles([new FakeFileHandle("hud.satd.json", serializeFile(RADAR, null)).asHandle(), new FakeFileHandle("again.satd.json", serializeFile(MENU, "newer")).asHandle()]);

      expect(kept("newer")).toEqual(newer);
    });

    it("should ask which goes on when the project of the file was only begun in another window, and changed there until it was taken over", async () => {
      const locks = new FakeLocks();

      vi.stubGlobal("navigator", { locks });
      await seed();
      pick("radar.satd.json", serializeFile(RADAR, "begun"));

      const release = locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}begun`);
      const opening = openProjectFile();

      await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Radar is open in another window"));

      const changed = createProject(createDocument({ name: "Radar" }));

      await writeProject("begun", changed, 5000);
      useProjectStore.getState().keep({ id: "begun", name: "Radar", count: 0, updatedAt: 5000 }, null);
      release();
      useDialogStore.getState().answer(EAnswer.CONFIRM);
      await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Which Radar do you want to go on with?"));
      useDialogStore.getState().answer(EAnswer.CANCEL);
      await opening;

      expect(kept("begun")?.count).toBe(0);
      expect(shown()).toBe("Speedometer");
      ["one", "begun"].forEach(releaseProject);
    });

    it("should ask which goes on when the project was changed since the file was, and change neither until it is answered", async () => {
      await seed();
      pick("speedometer.satd.json", serializeFile(SPEEDOMETER, "one"));
      await openProjectFile();
      add("c");

      const opening = openProjectFile();

      expect(await asked()).toBe("Which Speedometer do you want to go on with?");
      expect(useDialogStore.getState().question).toMatchObject({
        message: "The project was changed in this browser after speedometer.satd.json was last saved. 1 TextDraw is only in this browser.",
        versions: [{ title: "In this browser", count: 3 }, { title: "In the file", count: 2 }],
        alternative: "Open the file as another project",
      });

      useDialogStore.getState().answer(EAnswer.CANCEL);
      await opening;

      expect(count()).toBe(3);
      expect(useProjectStore.getState().projects).toHaveLength(2);
    });

    it("should say that the file was changed when that is what happened, and that both were when both were", async () => {
      const file = new FakeFileHandle("radar.satd.json", serializeProject(RADAR));

      await seed();
      await openLaunchedFiles([file.asHandle()]);
      file.change(serializeProject(createProject(createDocument({ name: "Radar", textdraws: [createTextDraw({ id: "r", name: "Dot", text: "changed" }), createTextDraw({ id: "s", name: "New" })] }))));

      const first = openLaunchedFiles([file.asHandle()]);

      await asked();
      expect((useDialogStore.getState().question as IVersionQuestion).message)
        .toBe("Something else changed radar.satd.json since SATD last had it. 1 TextDraw is only in the file and 1 TextDraw is in both and not the same.");
      useDialogStore.getState().answer(EAnswer.CANCEL);
      await first;
      add("x");

      const second = openLaunchedFiles([file.asHandle()]);

      await asked();
      expect((useDialogStore.getState().question as IVersionQuestion).message).toContain("Both the project in this browser and radar.satd.json were changed");
      useDialogStore.getState().answer(EAnswer.CANCEL);
      await second;
    });

    it("should go on with the project of this browser when that is the answer, with the file as it is and behind", async () => {
      const file = new FakeFileHandle("radar.satd.json", serializeProject(RADAR));

      await seed();
      await openLaunchedFiles([file.asHandle()]);

      const { id } = useProjectStore.getState();

      add("x");

      await switchProject("one");

      expect(shown()).toBe("Speedometer");

      const opening = openLaunchedFiles([file.asHandle()]);

      await asked();
      useDialogStore.getState().answer(EAnswer.FIRST);
      await opening;

      expect(useProjectStore.getState().id).toBe(id);
      expect(count()).toBe(2);
      expect(isFileBehind()).toBe(true);
      expect(file.writes).toBe(0);
    });

    it("should put the version of the file in place of the project when that is the answer, and bring the other back from the toast", async () => {
      await seed();
      add("c");
      await keepProject();
      pick("speedometer.satd.json", serializeFile(SPEEDOMETER, "one"));

      const opening = openProjectFile();

      await asked();
      useDialogStore.getState().answer(EAnswer.SECOND);
      await opening;

      expect(useProjectStore.getState().id).toBe("one");
      expect(count()).toBe(2);
      expect(kept("one")?.count).toBe(2);
      expect(isFileBehind()).toBe(false);
      expect(useProjectStore.getState().projects).toHaveLength(2);
      expect(toasts[0]?.description).toBe("Speedometer is now as speedometer.satd.json has it");

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(count()).toBe(3));

      expect(kept("one")?.count).toBe(3);
    });

    it("should bring the other version back beside the one of the file, once that was changed by anything", async () => {
      await seed();
      pick("speedometer.satd.json", serializeFile(MENU, "one"));

      const opening = openProjectFile();

      await asked();
      useDialogStore.getState().answer(EAnswer.SECOND);
      await opening;
      await vi.waitFor(() => expect(Date.now()).toBeGreaterThan(kept("one")?.updatedAt ?? 0));
      useViewStore.getState().setScreen({ width: 800, height: 600 });

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(toasts[1]?.description).toContain("is a project of its own, Speedometer (recovered)"));

      expect(useViewStore.getState().screen).toEqual({ width: 800, height: 600 });
      expect(kept("one")?.name).toBe("Menu");
      expect(useProjectStore.getState().projects.find(({ name }) => name === "Speedometer (recovered)")?.count).toBe(2);
    });

    it("should put the version of the file in place of a project that is not open, and keep the one that was", async () => {
      await seed();
      add("c");
      pick("menu.satd.json", serializeFile(createProject(createDocument({ name: "Menu", textdraws: [] })), "two"));

      const opening = openProjectFile();

      await asked();
      useDialogStore.getState().answer(EAnswer.SECOND);
      await opening;

      expect(useProjectStore.getState().id).toBe("two");
      expect(kept("two")?.count).toBe(0);
      await keepProject("one");

      expect(kept("one")?.count).toBe(3);
    });

    it("should go to the tab of a project that is open, with its history, and tell of the file it was opened from", async () => {
      await seed();
      add("c");
      useDocumentStore.getState().undo();
      await switchProject("two");
      pick("speedometer.satd.json", serializeFile(SPEEDOMETER, "one"));
      await openProjectFile();

      expect(shown()).toBe("Speedometer");
      expect(useDocumentStore.getState().history.future).toHaveLength(1);
      expect(useProjectStore.getState().file?.name).toBe("speedometer.satd.json");
      expect(toasts).toEqual([]);
    });

    it("should open the file as another project when that is the answer, and tie the file to that one alone", async () => {
      const file = new FakeFileHandle("radar.satd.json", serializeProject(RADAR));

      await seed();
      await openLaunchedFiles([file.asHandle()]);

      const { id } = useProjectStore.getState();

      add("x");

      const opening = openLaunchedFiles([file.asHandle()]);

      await asked();
      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);
      await opening;

      const other = useProjectStore.getState().id;

      expect(other).not.toBe(id);
      await keepProject(id);

      expect(kept(id)?.count).toBe(2);
      expect(kept(other)?.count).toBe(1);
      expect(await readTie(id)).toEqual([null, null]);
      expect(findWork(id)?.project.file).toBeNull();
      expect(await readTie(other)).toMatchObject([null, { name: "radar.satd.json" }]);
    });

    it("should know the project that is open in a browser that keeps nothing", async () => {
      fake.full = true;
      startProject("open");
      add("x");

      const file = new FakeFileHandle("untitled.satd.json");

      useProjectStore.getState().attach(createProjectFile({ name: "untitled.satd.json", handle: file.asHandle(), modifiedAt: file.modifiedAt }));
      expect(await saveProjectFile()).toBe(true);
      await openLaunchedFiles([file.asHandle()]);

      expect(useProjectStore.getState().id).toBe("open");
      expect(toasts.at(-1)?.description).toBe("Untitled is open already, just as untitled.satd.json has it");
    });
  });
});
