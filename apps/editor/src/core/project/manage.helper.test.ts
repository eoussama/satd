import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IProjectRecord } from "../types/storage.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createCustom } from "../../test/custom.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { makePrefab } from "../../test/prefabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { DATABASE_NAME, PROJECTS_STORE } from "../consts/storage.const.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { toPrefabProject } from "../prefab/library.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { readTie } from "../storage/ties.helper.ts";
import { closeTab } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { pinTab } from "../tabs/pin.helper.ts";
import { releaseProject } from "../window/hold.helper.ts";
import { hasUnkeptChanges, keepProject } from "./autosave.helper.ts";
import { duplicateProject, removeProject, switchProject } from "./manage.helper.ts";
import { createProject } from "./project.helper.ts";
import { restoreSession, showProject, startProject } from "./session.helper.ts";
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

/**
 * @description
 * Open the session on the speedometer, with the menu on a tab after it
 *
 * @returns A promise that settles once both are open
 */
async function seedBoth(): Promise<void> {
  await seed("one");
  await switchProject("two");
  await switchProject("one");
}

/**
 * @description
 * Read what the tabs are called, from the first to the last
 *
 * @returns The names
 */
function tabs(): Array<string> {
  return useTabsStore.getState().tabs.map(tab => tab.name);
}

describe("what is done with the projects", () => {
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

  describe("another project", () => {
    it("should show the other as the browser keeps it on a tab of its own, and keep the one that was on, which stays open", async () => {
      await seed("one");
      add("c");

      await switchProject("two");
      await keepProject("one");

      expect(kept("one")?.count).toBe(3);
      expect(tabs()).toEqual(["Speedometer", "Menu"]);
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

    it("should go to the tab of one that is open already, with its history, and open it no second time", async () => {
      await seed("one");
      add("c");
      await switchProject("two");
      await switchProject("one");

      expect(tabs()).toEqual(["Speedometer", "Menu"]);
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
    });

    it("should open one whose tab was closed with its history, and as another window changed it since when one did", async () => {
      await seed("one");
      add("c");
      await switchProject("two");
      await closeTab("one");
      await switchProject("one");

      expect(tabs()).toEqual(["Menu", "Speedometer"]);
      expect(useDocumentStore.getState().history.past).toHaveLength(1);

      await closeTab("one");
      await writeProject("one", SPEEDOMETER, Date.now() + 1000);
      await switchProject("one");

      expect(useDocumentStore.getState().history.past).toEqual([]);
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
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

      await switchProject("one");

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });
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
      await keepProject("one");

      const { id, projects } = useProjectStore.getState();

      expect(shown()).toBe("Speedometer copy");
      expect(id).not.toBe("one");
      expect(kept(id)).toMatchObject({ name: "Speedometer copy", count: 3 });
      expect(kept("one")).toMatchObject({ name: "Speedometer", count: 3 });
      expect(projects.map(project => project.name)).toContain("Speedometer copy");
      expect(toasts.map(toast => toast.description)).toEqual(["Duplicated as Speedometer copy"]);
    });

    it("should show the copy on the tab right after the one it was made of", async () => {
      await seedBoth();
      await duplicateProject();

      expect(tabs()).toEqual(["Speedometer", "Speedometer copy", "Menu"]);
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

    it("should take the project out of the browser and close its tab, which leaves the next one on", async () => {
      await seedBoth();
      await removeProject();

      expect(kept("one")).toBeUndefined();
      expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["two"]);
      expect(shown()).toBe("Menu");
      expect(tabs()).toEqual(["Menu"]);
      expect(useTabsStore.getState().closed).toEqual([]);
      expect(toasts.map(toast => toast.description)).toEqual(["Deleted Speedometer"]);
    });

    it("should show a new project when it was the only one open", async () => {
      await seed("one");
      await removeProject();

      expect(shown()).toBe("Untitled");
      expect(tabs()).toEqual(["Untitled"]);
      expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["two"]);
    });

    it("should bring the project back as it was, in its place, when the toast is taken up on it", async () => {
      await seedBoth();
      add("c");

      await removeProject();
      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(shown()).toBe("Speedometer"));

      expect(toasts[0]?.actionProps?.children).toBe("Undo");
      expect(tabs()).toEqual(["Speedometer", "Menu"]);
      expect(useProjectStore.getState().id).toBe("one");
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(3);
      expect(kept("one")?.count).toBe(3);
      expect(useProjectStore.getState().projects.map(project => project.id).toSorted()).toEqual(["one", "two"]);
    });

    it("should bring the project back pinned where it was, among the others that are", async () => {
      await seedBoth();
      pinTab("one", true);
      pinTab("two", true);

      await removeProject();
      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(shown()).toBe("Speedometer"));

      expect(useTabsStore.getState().tabs.map(({ id, isPinned }) => [id, isPinned])).toEqual([["one", true], ["two", true]]);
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

      await seedBoth();
      await writePicture("one", PICTURE);
      await removeProject();
      await writeProject("one", again, Date.now());

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(toasts).toHaveLength(2));

      const recovered = useProjectStore.getState().projects.find(project => project.name === "Speedometer (recovered)");

      expect(toasts[1]).toMatchObject({ description: "Speedometer was opened again or changed meanwhile, and stays as it is now. What you brought back is a project of its own, Speedometer (recovered). It is under Open recent in the File menu.", type: EToastTone.ERROR });
      expect(kept("one")?.count).toBe(5);
      expect(recovered?.count).toBe(2);
      expect((await readPicture(recovered?.id ?? ""))[1]).toEqual(PICTURE);
      expect(shown()).toBe("Menu");
    });

    it("should say of a prefab that is brought back beside one that came from its file meanwhile where prefabs are, which no list of projects has", async () => {
      const button = toPrefabProject(makePrefab());

      await seedBoth();
      showProject("three", button);
      await keepProject();
      await removeProject();
      await writeProject("three", button, Date.now());

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(toasts[1]?.description).toBe("Button was opened again or changed meanwhile, and stays as it is now. What you brought back is a prefab of its own, Button (recovered). It is among your prefabs."));

      expect(useProjectStore.getState().projects.find(project => project.name === "Button (recovered)")?.isPrefab).toBe(true);
    });

    it("should bring the project back beside one another window has by now", async () => {
      const locks = new FakeLocks();

      vi.stubGlobal("navigator", { locks });
      await seedBoth();
      await removeProject();
      locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);

      toasts[0]?.actionProps?.onClick();
      await vi.waitFor(() => expect(toasts[1]?.description).toContain("Speedometer was opened again or changed meanwhile"));

      expect(kept("one")).toBeUndefined();
      expect(shown()).toBe("Menu");
      releaseProject("two");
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

    it("should delete that one and nothing of another whose tab is gone to while it is being deleted", async () => {
      await seedBoth();
      await goToTab("two");
      add("c");
      await goToTab("one");

      const removing = removeProject();

      // The browser is still keeping the last of the one that goes.
      await Promise.resolve();
      await Promise.resolve();
      await goToTab("two");
      await removing;

      expect(tabs()).toEqual(["Menu"]);
      expect(useProjectStore.getState().id).toBe("two");
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(kept("one")).toBeUndefined();

      await keepProject();

      expect(hasUnkeptChanges()).toBe(false);
      expect(kept("two")).toBeDefined();
    });
  });

  describe("a new project", () => {
    it("should be on a tab of its own, called what no other that is open is", async () => {
      await seed("one");
      startProject();
      add("a");
      startProject();

      expect(tabs()).toEqual(["Speedometer", "Untitled", "Untitled 2"]);
    });
  });
});
