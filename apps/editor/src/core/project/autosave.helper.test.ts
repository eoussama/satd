import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IPictureRecord } from "../types/picture.type.ts";
import type { IProjectRecord } from "../types/storage.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createProjectFile } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { DEFAULT_BACKGROUND, NEW_PICTURE_ID } from "../consts/background.const.ts";
import { ENGINE_PART } from "../consts/part.const.ts";
import { TEXT_WAIT } from "../consts/project.const.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { DATABASE_NAME, PENDING_STORAGE_KEY, PENDING_STORAGE_PREFIX, PROJECTS_STORE } from "../consts/storage.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import * as engine from "../sheet/engine.helper.ts";
import * as database from "../storage/database.helper.ts";
import { readPicture, writePicture } from "../storage/pictures.helper.ts";
import { parseAsideProject, toProjectRecord, writeProject } from "../storage/projects.helper.ts";
import { listStorage } from "../storage/storage.helper.ts";
import { readTabs } from "../tabs/record.helper.ts";
import { showOnTab } from "../tabs/show.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { deleteInTurn, hasOnlyHere, hasUnkeptChanges, isLeavingUnsafe, keepProject, retryKeeping, watchProject } from "./autosave.helper.ts";
import { removeProject } from "./manage.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { createProject, parseProject } from "./project.helper.ts";
import { restoreSession, startProject } from "./session.helper.ts";
import { hasOnlyShown, setOnlyShown } from "./shown.helper.ts";



const DELAY = 300;

let fake: IFakeIndexedDb;
let stop: () => void = () => {};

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
 * Read what the browser keeps of a project
 *
 * @param id - The id of the project
 * @returns The record of the project, or nothing when the browser keeps none
 */
function kept(id: string = "one"): IProjectRecord | undefined {
  return fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.get(id) as IProjectRecord | undefined;
}

/**
 * @description
 * Let the time of the wait pass, and what it starts run to its end
 *
 * @param time - How long to let pass, in milliseconds
 * @returns A promise that settles once everything that was due has run
 */
async function pass(time: number = DELAY): Promise<void> {
  await vi.advanceTimersByTimeAsync(time);
  await keepProject();
}

describe("keeping the project in the browser", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(5000);
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    startProject("one");
    stop = watchProject(DELAY);
  });

  afterEach(async () => {
    stop();
    await keepProject();
    database.closeDatabase();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe("a project that was left for another", () => {
    /**
     * @description
     * Leave the project that is on for a new one on a tab of its own
     *
     * @param id - The id of the new one
     */
    function leave(id: string): void {
      showOnTab(id, () => {
        useSheetStore.getState().open(null);
        useDocumentStore.getState().open(createDocument({ name: id }));
        useProjectStore.getState().settle(readProjectMark(), null);
        useProjectStore.getState().report(ESaveStatus.SAVED);
      });
    }

    it("should be kept as if it were still on, a moment after it was left", async () => {
      add("a");
      leave("two");

      expect(kept()).toBeUndefined();
      expect(hasUnkeptChanges("one")).toBe(true);
      expect(hasUnkeptChanges()).toBe(false);

      await pass();

      expect(kept()).toMatchObject({ name: "Untitled", count: 1 });
      expect(hasUnkeptChanges("one")).toBe(false);
      expect(findWork("one")?.project.status).toBe(ESaveStatus.SAVED);
      expect(kept("two")).toBeUndefined();
    });

    it("should be kept with nothing of the one that is edited meanwhile, while the browser is still writing it", async () => {
      add("a");

      const writing = keepProject();

      add("b");
      leave("two");
      add("c");
      await writing;
      await pass();

      expect(parseProject(kept()?.project ?? "")[1]?.document.textdraws.map(textdraw => textdraw.id)).toEqual(["a", "b"]);
      expect(parseProject(kept("two")?.project ?? "")[1]?.document.textdraws.map(textdraw => textdraw.id)).toEqual(["c"]);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });

    it("should be put aside with the others as the window is left, and kept with them", async () => {
      add("a");
      leave("two");
      add("b");
      window.dispatchEvent(new Event("pagehide"));

      expect(listStorage(PENDING_STORAGE_PREFIX).toSorted()).toEqual([`${PENDING_STORAGE_PREFIX}one`, `${PENDING_STORAGE_PREFIX}two`]);

      await keepProject();

      expect(kept()?.count).toBe(1);
      expect(kept("two")?.count).toBe(1);
      expect(listStorage(PENDING_STORAGE_PREFIX)).toEqual([]);
    });

    it("should be told apart by the name it has as the window is left, for its tab to have it again after a reload", () => {
      useDocumentStore.getState().change("Rename project", document => ({ ...document, name: "Speedometer" }));
      window.dispatchEvent(new Event("pagehide"));

      expect(readTabs().tabs.at(-1)?.name).toBe("Speedometer");
    });

    it("should say on its own that the browser could not keep it, hold the window for it, and be tried again when there is a reason to", async () => {
      add("a");
      leave("two");
      fake.full = true;
      await pass();

      expect(findWork("one")?.project).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
      expect(hasOnlyHere("one")).toBe(true);
      expect(isLeavingUnsafe()).toBe(true);

      fake.full = false;
      retryKeeping();
      await keepProject();

      expect(kept()?.count).toBe(1);
      expect(findWork("one")?.project).toMatchObject({ status: ESaveStatus.SAVED, failure: null });
      expect(isLeavingUnsafe()).toBe(false);
    });

    it("should hold the window when its file is behind, as the one that is on does", () => {
      useProjectStore.getState().attach(createProjectFile());
      add("a");
      leave("two");

      expect(isLeavingUnsafe()).toBe(true);
    });
  });

  describe("a new project", () => {
    it("should keep nothing of a project nobody changed", async () => {
      await pass();

      expect(kept()).toBeUndefined();
      expect(fake.writes).toBe(0);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });

    it("should keep nothing of a project that was only panned and zoomed", async () => {
      useViewStore.getState().panBy({ x: 40, y: 10 });
      useViewStore.getState().zoomBy(2, { x: 0, y: 0 });

      expect(hasUnkeptChanges()).toBe(false);

      await pass();

      expect(kept()).toBeUndefined();
    });

    it("should keep the project a moment after its first change, and list it", async () => {
      add("a");

      expect(hasUnkeptChanges()).toBe(true);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVING);
      expect(kept()).toBeUndefined();

      await pass();

      expect(kept()).toMatchObject({ id: "one", name: "Untitled", count: 1, updatedAt: 5000 + DELAY });
      expect(parseProject(kept()?.project ?? "")[1]?.document).toEqual(useDocumentStore.getState().history.present.state);
      expect(useProjectStore.getState().projects).toEqual([{ id: "one", name: "Untitled", count: 1, updatedAt: 5000 + DELAY }]);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
      expect(hasUnkeptChanges()).toBe(false);
    });

    it("should keep a project whose screen changed, or in which something was hidden", async () => {
      useViewStore.getState().setScreen({ width: 1280, height: 720 });
      await pass();

      expect(parseProject(kept()?.project ?? "")[1]?.editor.screen).toEqual({ width: 1280, height: 720 });
    });
  });

  describe("a new project over a picture of the user's own", () => {
    const [SERVER, OTHER] = ["server.png", "other.png"].map(name => ({ name, type: "image/png", bytes: Uint8Array.from([137, 80, 78, 71]) })) as [IPictureRecord, IPictureRecord];

    beforeEach(async () => {
      vi.stubGlobal("createImageBitmap", async () => ({ width: 640, height: 448 }));
      await writePicture(NEW_PICTURE_ID, SERVER);
      useSettingsStore.getState().setEditor({ background: { ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE } });
      startProject("one");
      await vi.waitFor(() => expect(usePictureStore.getState().picture?.name).toBe("server.png"));
    });

    it("should have the browser keep the picture with the first edit, and not only with the project a moment later", async () => {
      add("a");
      await vi.advanceTimersByTimeAsync(1);

      expect(kept()).toBeUndefined();
      expect((await readPicture("one"))[1]?.name).toBe("server.png");

      await pass();

      expect(kept()?.count).toBe(1);
    });

    it("should have it said which one it is as it is put aside before the browser had it, and nothing said once it has", async () => {
      const read = (): string | undefined => parseAsideProject(JSON.parse(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`) ?? "null"))?.picture;

      // What new projects begin with by then is not what this one does.
      await writePicture(NEW_PICTURE_ID, OTHER);
      add("a");
      window.dispatchEvent(new Event("pagehide"));

      expect(read()).toBe("4 server.png");

      await pass();
      add("b");
      window.dispatchEvent(new Event("pagehide"));

      expect(read()).toBeUndefined();
      expect((await readPicture("one"))[1]?.name).toBe("server.png");
    });
  });

  describe("how the project is exported", () => {
    it("should be kept with the project, a moment after it changes", async () => {
      useExportStore.getState().setPawn({ functions: true });

      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVING);

      await pass();

      expect(parseProject(kept()?.project ?? "")[1]?.editor.export?.pawn.functions).toBe(true);
    });
  });

  describe("a project the browser keeps", () => {
    beforeEach(async () => {
      add("a");
      await pass();
    });

    it("should not write before the wait is over, and write once for every change made meanwhile", async () => {
      add("b");
      await vi.advanceTimersByTimeAsync(DELAY - 1);
      add("c");

      expect(fake.writes).toBe(1);

      await pass(1);

      expect(fake.writes).toBe(2);
      expect(kept()?.count).toBe(3);
    });

    it("should keep what is hidden and locked, the screen, the camera, the background and the hover color beside the document", async () => {
      useDocumentStore.getState().setHidden(["a"], true);
      useDocumentStore.getState().setLocked(["a"], true);
      useViewStore.getState().panBy({ x: -25, y: 40 });
      useViewStore.getState().setBackground({ kind: EBackground.CHECKERBOARD, color: 0x112233FF });
      useViewStore.getState().setHoverColor(0xFF000080);
      await pass();

      expect(parseProject(kept()?.project ?? "")[1]?.editor).toEqual({
        hidden: ["a"],
        locked: ["a"],
        screen: useViewStore.getState().screen,
        camera: useViewStore.getState().camera,
        background: { kind: EBackground.CHECKERBOARD, color: 0x112233FF },
        hoverColor: 0xFF000080,
        customs: [],
        export: null,
        sheet: null,
      });
    });

    it("should list the project as edited when it was, and not when it was only looked at from elsewhere", async () => {
      vi.setSystemTime(9000);
      useViewStore.getState().panBy({ x: 40, y: 10 });
      await pass();

      expect(fake.writes).toBe(2);
      expect(kept()?.updatedAt).toBe(5000 + DELAY);

      add("b");
      await pass();

      expect(kept()?.updatedAt).toBeGreaterThanOrEqual(9000);
      expect(useProjectStore.getState().projects[0]?.updatedAt).toBe(kept()?.updatedAt);
    });

    it("should keep where the project is looked at from once the camera has rested, in one writing, and say nothing of it", async () => {
      for (let step = 0; step < 5; step++) {
        useViewStore.getState().panBy({ x: 10, y: 4 });
        await vi.advanceTimersByTimeAsync(DELAY - 1);

        expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
      }

      expect(fake.writes).toBe(1);

      await vi.advanceTimersByTimeAsync(1);

      expect(fake.writes).toBe(2);
      expect(parseProject(kept()?.project ?? "")[1]?.editor.camera).toEqual(useViewStore.getState().camera);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });

    it("should write what a drag on the canvas did once it ends, and nothing in the middle of it", async () => {
      useToolStore.getState().hold(useDocumentStore.getState());
      add("b");
      await vi.advanceTimersByTimeAsync(DELAY * 3);

      expect(fake.writes).toBe(1);

      add("c");
      useToolStore.getState().hold(null);
      await vi.advanceTimersByTimeAsync(DELAY);

      expect(fake.writes).toBe(2);
      expect(kept()?.count).toBe(3);
    });

    it("should not write what only shows, and write an edit made before it once everything is put back", async () => {
      add("b");

      const { background, camera, screen, restore, setBackground } = useViewStore.getState();

      setOnlyShown(() => {});
      setBackground({ ...background, kind: EBackground.CHECKERBOARD });
      await vi.advanceTimersByTimeAsync(DELAY * 3);

      expect(fake.writes).toBe(1);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVING);

      setOnlyShown(null);
      restore(screen, camera, background);
      await vi.advanceTimersByTimeAsync(DELAY);

      expect(fake.writes).toBe(2);
      expect(kept()?.count).toBe(2);
      expect(parseProject(kept()?.project ?? "")[1]?.editor.background).toEqual(background);
    });

    it("should have nothing to write of what only showed", async () => {
      const { background, camera, screen, restore, setBackground } = useViewStore.getState();

      setOnlyShown(() => {});
      setBackground({ ...background, kind: EBackground.CHECKERBOARD });

      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);

      setOnlyShown(null);
      restore(screen, camera, background);
      await vi.advanceTimersByTimeAsync(DELAY * 2);

      expect(fake.writes).toBe(1);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });

    it("should have what only shows put back first when the project is to be kept right now", async () => {
      const { background, camera, screen, restore, setBackground } = useViewStore.getState();

      add("b");
      setBackground({ ...background, kind: EBackground.CHECKERBOARD });
      setOnlyShown(() => {
        setOnlyShown(null);
        restore(screen, camera, background);
      });
      await keepProject();

      expect(hasOnlyShown()).toBe(false);
      expect(kept()?.count).toBe(2);
      expect(parseProject(kept()?.project ?? "")[1]?.editor.background).toEqual(background);
    });

    it("should not have an edit wait for the camera to rest", async () => {
      useViewStore.getState().panBy({ x: 10, y: 4 });
      await vi.advanceTimersByTimeAsync(DELAY - 1);
      add("b");

      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVING);

      await vi.advanceTimersByTimeAsync(DELAY - 1);
      useViewStore.getState().panBy({ x: 10, y: 4 });

      expect(fake.writes).toBe(1);

      await vi.advanceTimersByTimeAsync(1);

      expect(fake.writes).toBe(2);
      expect(kept()?.count).toBe(2);
    });

    it("should write one after the other: a keeping asked for while another is under way waits for it, and finds nothing left to write", async () => {
      add("b");
      void keepProject();
      await keepProject();

      expect(fake.writes).toBe(2);
      expect(kept()?.count).toBe(2);
    });

    it("should say the project is kept again when a change is undone before it was written, and write nothing", async () => {
      add("b");
      useDocumentStore.getState().undo();

      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);

      await pass();

      expect(fake.writes).toBe(1);
    });

    it("should write nothing for what changes nothing of the project", async () => {
      useViewStore.getState().toggleHand();
      useDocumentStore.getState().select(["a"]);
      await pass();

      expect(fake.writes).toBe(1);
    });

    it("should keep the project at once when it is asked to, without waiting", async () => {
      add("b");
      await keepProject();

      expect(kept()?.count).toBe(2);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });

    describe("with a text of the user's that takes a while to be brought to the document", () => {
      let arrive: () => void;

      beforeEach(async () => {
        await ENGINE_PART.load();
        useSheetStore.getState().open("// Mine\na { }\n");
        vi.spyOn(engine, "settleKeptText").mockReturnValueOnce(new Promise(resolve => void (arrive = resolve)));
      });

      afterEach(() => vi.restoreAllMocks());

      it("should be written once that is done, as it is by then", async () => {
        add("b");
        await vi.advanceTimersByTimeAsync(DELAY);

        expect(kept()?.count).toBe(1);

        add("c");
        arrive();
        await keepProject();

        expect(kept()?.count).toBe(3);
        expect(parseProject(kept()?.project ?? "")[1]?.editor.sheet).toContain("C {");
      });

      it("should lose nothing when the window is left meanwhile: everything is put aside at once, with the text", async () => {
        add("b");
        await vi.advanceTimersByTimeAsync(DELAY);
        window.dispatchEvent(new Event("pagehide"));

        const aside = parseAsideProject(JSON.parse(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`) ?? "null"));

        expect(aside?.record.count).toBe(2);
        expect(parseProject(aside?.record.project ?? "")[1]?.editor.sheet).toContain("B {");

        arrive();
        await keepProject();

        expect(kept()?.count).toBe(2);
      });

      it("should have a value that began to show meanwhile put back, and be written without it", async () => {
        const { background, camera, screen, restore, setBackground } = useViewStore.getState();

        add("b");
        await vi.advanceTimersByTimeAsync(DELAY);
        setBackground({ ...background, kind: EBackground.CHECKERBOARD });
        setOnlyShown(() => {
          setOnlyShown(null);
          restore(screen, camera, background);
        });
        arrive();
        await vi.waitFor(() => expect(kept()?.count).toBe(2));

        expect(hasOnlyShown()).toBe(false);
        expect(parseProject(kept()?.project ?? "")[1]?.editor.background).toEqual(background);
      });

      it("should be written without it when it does not come to an end", async () => {
        add("b");
        await vi.advanceTimersByTimeAsync(DELAY + TEXT_WAIT);
        await keepProject();

        expect(kept()?.count).toBe(2);
      });
    });

    it("should keep the project at once when the page is hidden, and when it is left", async () => {
      add("b");
      vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
      document.dispatchEvent(new Event("visibilitychange"));
      await keepProject();

      expect(kept()?.count).toBe(2);

      add("c");
      window.dispatchEvent(new Event("pagehide"));
      await keepProject();

      expect(kept()?.count).toBe(3);
      vi.restoreAllMocks();
    });

    it("should put the project aside at once as the page is left, for a window that is gone before the database answers", () => {
      add("b");
      window.dispatchEvent(new Event("pagehide"));

      const aside = parseAsideProject(JSON.parse(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`) ?? "null"));

      expect(aside?.record).toMatchObject({ version: 1, id: "one", count: 2 });
      expect(aside?.since).toBe(kept()?.updatedAt);
      expect(parseProject(aside?.record.project ?? "")[1]?.document).toEqual(useDocumentStore.getState().history.present.state);
      expect(kept()?.count).toBe(1);
    });

    it("should leave the database alone as the page is put away for the back button, once all of it is aside", async () => {
      const stop = vi.spyOn(database, "stopDatabase").mockImplementation(() => {});
      const leave = (): boolean => window.dispatchEvent(Object.assign(new Event("pagehide"), { persisted: true }));

      add("b");
      leave();
      await vi.advanceTimersByTimeAsync(0);

      expect(stop).toHaveBeenCalledOnce();
      expect(parseAsideProject(JSON.parse(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`) ?? "null"))?.record.count).toBe(2);
      expect(kept()?.count).toBe(1);

      // What is too large to put aside can only go there.
      const { localStorage: storage } = window;

      vi.stubGlobal("localStorage", {
        setItem: () => {
          throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        },
      });
      leave();
      await keepProject();
      vi.stubGlobal("localStorage", storage);

      expect(stop).toHaveBeenCalledOnce();
      expect(kept()?.count).toBe(2);
      stop.mockRestore();
    });

    it("should put what is still being typed in a field aside as typed, as the page is hidden, and leave the field to be typed on in", () => {
      const input = document.createElement("input");

      input.addEventListener("focusout", () => add("typed"), { once: true });
      document.body.append(input);
      input.focus();
      vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
      document.dispatchEvent(new Event("visibilitychange"));

      expect(parseAsideProject(JSON.parse(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`) ?? "null"))?.record.count).toBe(2);
      expect(document.activeElement).toBe(input);
      input.remove();
    });

    it("should put what is still being typed in a field aside as typed, as the page is left", () => {
      const input = document.createElement("input");

      input.addEventListener("blur", () => add("typed"));
      document.body.append(input);
      input.focus();
      window.dispatchEvent(new Event("pagehide"));
      input.remove();

      expect(parseAsideProject(JSON.parse(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`) ?? "null"))?.record.count).toBe(2);
    });

    it("should put it aside where the browser takes the focus from nothing any more, as Safari does on a page it puts away", () => {
      const input = document.createElement("input");
      const heard: Array<string> = [];

      input.addEventListener("blur", () => heard.push("blur"));
      document.body.addEventListener("focusout", () => add("typed"), { once: true });
      document.body.append(input);
      input.focus();
      vi.spyOn(input, "blur").mockImplementation(() => {});
      window.dispatchEvent(new Event("pagehide"));
      input.remove();

      expect(heard).toEqual(["blur"]);
      expect(parseAsideProject(JSON.parse(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`) ?? "null"))?.record.count).toBe(2);
    });

    it("should let go of what was put aside once the database has it", async () => {
      add("b");
      window.dispatchEvent(new Event("pagehide"));
      await keepProject();

      expect(kept()?.count).toBe(2);
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).toBeNull();
    });

    it("should put nothing aside for a project the database has as it is", () => {
      window.dispatchEvent(new Event("pagehide"));

      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).toBeNull();
    });

    it("should leave aside what the database could not take", async () => {
      add("b");
      fake.full = true;
      window.dispatchEvent(new Event("pagehide"));
      await keepProject();

      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}one`)).not.toBeNull();
    });

    it("should let go of what was put aside of a project that is deleted, which would be there again the next time", async () => {
      localStorage.setItem(`${PENDING_STORAGE_PREFIX}two`, JSON.stringify({ record: toProjectRecord("two", createProject(createDocument({ name: "Two" })), 6000), since: 5000 }));
      await writeProject("two", createProject(createDocument({ name: "Two" })), 5000);
      await deleteInTurn("two");
      await restoreSession();

      expect(listStorage(PENDING_STORAGE_KEY)).toEqual([]);
      expect(kept("two")).toBeUndefined();
      expect(useProjectStore.getState().projects.map(({ id }) => id)).toEqual(["one"]);
    });

    it("should let go of what was put aside of a project that is deleted before the browser had room for it", async () => {
      startProject("new");
      add("b");
      fake.full = true;
      window.dispatchEvent(new Event("pagehide"));
      await keepProject();
      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}new`)).not.toBeNull();

      vi.spyOn(useDialogStore.getState(), "ask").mockResolvedValue(EAnswer.CONFIRM);
      await removeProject("new");
      vi.restoreAllMocks();

      expect(localStorage.getItem(`${PENDING_STORAGE_PREFIX}new`)).toBeNull();
      fake.full = false;
    });

    it("should keep what changed while the browser was writing, in a writing of its own", async () => {
      fake.onWrite = () => {
        fake.onWrite = null;
        add("c");
      };
      add("b");
      await pass();

      expect(fake.writes).toBe(3);
      expect(kept()?.count).toBe(3);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });
  });

  describe("a browser that does not keep", () => {
    it("should say that there is no room left, and keep working", async () => {
      fake.full = true;
      add("a");
      await pass();

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
      expect(hasUnkeptChanges()).toBe(true);
    });

    it("should say that the browser keeps nothing", async () => {
      fake.refused = new DOMException("The operation is insecure.", "SecurityError");
      add("a");
      await pass();

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.UNAVAILABLE });
    });

    it("should try again at the next change, and say the project is kept once it is", async () => {
      fake.full = true;
      add("a");
      await pass();
      fake.full = false;
      add("b");
      await pass();

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.SAVED, failure: null });
      expect(kept()?.count).toBe(2);
    });

    it("should go on saying that the project could not be kept while it is tried again", async () => {
      fake.full = true;
      add("a");
      await pass();
      add("b");

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });

      await vi.advanceTimersByTimeAsync(DELAY);

      expect(fake.writes).toBe(0);
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });
    });
  });

  describe("a project another window kept later", () => {
    /**
     * @description
     * Have another window keep the project with one TextDraw more, later than this window knows of
     *
     * @returns A promise that settles with the record the other window kept
     */
    const keepElsewhere = async (): Promise<IProjectRecord> => {
      const record = toProjectRecord("one", createProject(createDocument({ name: "Elsewhere", textdraws: [createTextDraw({ id: "x", name: "X" })] })), Date.now() + 1000);

      await database.openDatabase();
      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.set("one", record);

      return record;
    };

    it("should not write over it after an edit, say that the browser keeps a later version, and hold the window", async () => {
      add("a");
      await pass();

      const elsewhere = await keepElsewhere();

      add("b");
      await pass();

      expect(kept()).toEqual(elsewhere);
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.ELSEWHERE });
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(isLeavingUnsafe()).toBe(true);
    });

    it("should not write over it when the project is only looked at from elsewhere, and say so", async () => {
      add("a");
      await pass();

      const elsewhere = await keepElsewhere();

      useViewStore.getState().panBy({ x: 40, y: 10 });
      await pass();

      expect(kept()).toEqual(elsewhere);
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.ELSEWHERE });
      expect(isLeavingUnsafe()).toBe(false);
    });

    it("should not write a project it never knew the browser to keep over one the browser keeps under its id", async () => {
      const elsewhere = await keepElsewhere();

      add("a");
      await pass();

      expect(kept()).toEqual(elsewhere);
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.ELSEWHERE });
    });

    it("should go on keeping the project it kept last itself", async () => {
      add("a");
      await pass();
      vi.setSystemTime(9000);
      add("b");
      await pass();
      useViewStore.getState().panBy({ x: 40, y: 10 });
      await pass();
      add("c");
      await pass();

      expect(kept()?.count).toBe(3);
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.SAVED, failure: null });
    });
  });

  describe("a project that is being opened", () => {
    it("should keep nothing while the project is being opened, and nothing of what opening it changed", async () => {
      add("a");
      await pass();
      startProject("two");
      await pass();

      expect(kept("two")).toBeUndefined();
      expect(kept("one")?.count).toBe(1);
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });

    it("should have nothing to keep while there is nothing to compare with", () => {
      useProjectStore.getState().open("two");
      add("a");

      expect(hasUnkeptChanges()).toBe(false);
    });
  });

  describe("closing the window", () => {
    /**
     * @description
     * Tell the window it is about to close
     *
     * @returns Whether the editor had the browser ask first
     */
    function close(): boolean {
      const event = new Event("beforeunload", { cancelable: true });

      window.dispatchEvent(event);

      return event.defaultPrevented;
    }

    it("should let the window close when the browser keeps the project", async () => {
      add("a");
      await pass();

      expect(isLeavingUnsafe()).toBe(false);
      expect(close()).toBe(false);
    });

    it("should have the browser ask when the project could not be kept and has changes", async () => {
      fake.full = true;
      add("a");
      await pass();

      expect(isLeavingUnsafe()).toBe(true);
      expect(close()).toBe(true);
    });

    it("should have the browser ask while a project that could not be kept is tried again after another change", async () => {
      fake.full = true;
      add("a");
      await pass();
      add("b");

      expect(isLeavingUnsafe()).toBe(true);
      expect(close()).toBe(true);
    });

    it("should let the window close when the project could not be kept and its file has every change, until the next one", async () => {
      fake.full = true;
      add("a");
      await pass();
      useProjectStore.getState().attach(createProjectFile());

      expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);
      expect(isLeavingUnsafe()).toBe(false);
      expect(close()).toBe(false);

      add("b");

      expect(close()).toBe(true);

      useSettingsStore.getState().setEditor({ confirmations: { ...useSettingsStore.getState().settings.editor.confirmations, [EConfirmation.LEAVE_FILE]: false } });

      expect(close()).toBe(true);
    });

    it("should let the window close when what could not be kept is only where the project is looked at from", async () => {
      add("a");
      await pass();
      fake.full = true;
      useViewStore.getState().panBy({ x: 40, y: 10 });
      await pass();

      expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);
      expect(close()).toBe(false);
    });

    it("should have the browser ask when the file of the project is behind", async () => {
      useProjectStore.getState().attach(createProjectFile());
      add("a");
      await pass();

      expect(close()).toBe(true);
    });

    it("should let the window close over a file that is behind when the settings have the editor not ask", async () => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });
      useProjectStore.getState().attach(createProjectFile());
      add("a");
      await pass();

      expect(close()).toBe(false);
    });
  });

  describe("stopping", () => {
    it("should keep nothing once the watching has stopped, and no longer hold the window", async () => {
      stop();
      add("a");
      await vi.advanceTimersByTimeAsync(DELAY * 2);

      expect(kept()).toBeUndefined();
      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVED);
    });

    it("should give up on a writing that was waiting", async () => {
      add("a");
      stop();
      await vi.advanceTimersByTimeAsync(DELAY * 2);

      expect(kept()).toBeUndefined();
    });
  });
});
