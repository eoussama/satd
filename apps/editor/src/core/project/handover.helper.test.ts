import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";
import type { IOtherWindow } from "../../test/windows.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useNoticeStore } from "../../state/notice.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createProjectFile, FakeFileHandle } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { recordToasts } from "../../test/toasts.ts";
import { FakeChannel, openOtherWindow } from "../../test/windows.ts";
import { holdFocus } from "../command-menu/field.helper.ts";
import { SETTINGS_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { DATABASE_NAME, NOTICES_STORAGE_KEY, PROJECT_STORAGE_KEY, PROJECTS_STORE } from "../consts/storage.const.ts";
import { PROJECT_LOCK_PREFIX, WINDOW_CHANNEL } from "../consts/window.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { EOutlineReason } from "../enums/outline-reason.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { EStorageArea } from "../enums/storage-area.enum.ts";
import { EStorageFailure } from "../enums/storage-failure.enum.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { followGame } from "../game/game.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { readStorage } from "../storage/storage.helper.ts";
import { closeTab } from "../tabs/closing.helper.ts";
import { goToTab } from "../tabs/going.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { closeChannel } from "../window/channel.helper.ts";
import { isHeld, releaseProject } from "../window/hold.helper.ts";
import { deleteInTurn, hasUnkeptChanges, isLeavingUnsafe, keepProject } from "./autosave.helper.ts";
import { goOnHere, saveLeftover, watchWindows } from "./handover.helper.ts";
import { switchProject } from "./manage.helper.ts";
import { createProject } from "./project.helper.ts";
import { restoreSession } from "./session.helper.ts";
import { setOnlyShown } from "./shown.helper.ts";
import { isFileBehind, snapshotProject } from "./snapshot.helper.ts";
import { keepTie, toFileTie } from "./tie.helper.ts";



vi.mock("../game/game.helper.ts", async original => ({ ...await original<typeof import("../game/game.helper.ts")>(), followGame: vi.fn(async () => {}) }));

const HUD = createProject(createDocument({ name: "Hud", textdraws: [createTextDraw({ id: "a", name: "A" })] }));
const MENU = createProject(createDocument({ name: "Menu" }));
const LOCK = `${PROJECT_LOCK_PREFIX}one`;

let fake: IFakeIndexedDb;
let locks: FakeLocks;
let other: IOtherWindow;
let toasts: Array<IAskedToast> = [];
let stops: Array<() => void> = [];

/**
 * @description
 * Add a TextDraw to the document of this window
 *
 * @param id - The id of the TextDraw
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

/**
 * @description
 * Count the TextDraws the browser keeps of a project
 *
 * @param id - The id of the project
 * @returns How many, or nothing when the browser keeps no such project
 */
function keptCount(id: string): number | undefined {
  return (fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.get(id) as { count: number } | undefined)?.count;
}

/**
 * @description
 * Take the project of this window over from the other one, the way a window does
 *
 * @returns A promise that settles once this window has left it, with what gives it back
 */
async function takeOver(): Promise<() => void> {
  other.say({ kind: EWindowMessage.ASK, project: "one", from: "other" });
  await vi.waitFor(() => expect(other.heard.some(note => note.kind === EWindowMessage.ANSWER)).toBe(true));

  const release = locks.holdElsewhere(LOCK, true);

  await vi.waitFor(() => expect(isHeld("one")).toBe(false));

  return release;
}

describe("a window beside others", () => {
  beforeEach(async () => {
    const recording = recordToasts();

    fake = createFakeIndexedDb();
    locks = new FakeLocks();
    vi.stubGlobal("indexedDB", fake.factory);
    vi.stubGlobal("BroadcastChannel", FakeChannel);
    Object.defineProperty(navigator, "locks", { value: locks, configurable: true });
    ({ toasts } = recording);

    await writeProject("one", HUD, 1000);
    await writeProject("two", MENU, 500);
    localStorage.setItem(PROJECT_STORAGE_KEY, "\"one\"");
    await restoreSession();
    other = openOtherWindow(WINDOW_CHANNEL);
    stops = [watchWindows(), recording.stop, () => other.close()];
  });

  afterEach(async () => {
    await keepProject();
    stops.forEach(stop => stop());
    ["one", "two"].forEach(releaseProject);
    closeChannel();
    closeDatabase();
    Object.defineProperty(navigator, "locks", { value: undefined, configurable: true });
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  describe("asked for its project", () => {
    it("should keep every change first, answer, and show the project without editing it", async () => {
      useDialogStore.getState().openSettings(ESettingsSection.CANVAS);
      add("b");
      await takeOver();

      expect(keptCount("one")).toBe(2);
      expect(other.heard.at(-1)).toEqual({ kind: EWindowMessage.ANSWER, project: "one", to: "other", isKept: true });
      expect(useProjectStore.getState()).toMatchObject({ id: "one", away: EAway.TAKEN, kept: null });
      expect(useDialogStore.getState().settings).toBe(false);

      add("c");

      expect(hasUnkeptChanges()).toBe(false);
      expect(isLeavingUnsafe()).toBe(false);
    });

    it("should take what is being typed in a field as typed", async () => {
      const input = document.createElement("input");

      input.addEventListener("blur", () => add("typed"));
      document.body.append(input);
      input.focus();
      await takeOver();
      input.remove();

      expect(keptCount("one")).toBe(2);
    });

    it("should take what is being typed in a field under the command menu as typed too", async () => {
      const [input, menu] = [document.createElement("input"), document.createElement("input")];

      input.addEventListener("focusout", () => add("typed"));
      document.body.append(input, menu);
      input.focus();
      holdFocus();
      menu.focus();

      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);

      await takeOver();
      [input, menu].forEach(field => field.remove());

      expect(keptCount("one")).toBe(2);
    });

    it("should keep nothing that only shows, and close the command menu it is gone through in", async () => {
      const { beginGesture, cancelGesture, updateGesture } = useDocumentStore.getState();

      add("b");
      useDialogStore.getState().openMenu();
      beginGesture("Change");
      updateGesture(document => ({ ...document, textdraws: [] }));
      setOnlyShown(() => {
        setOnlyShown(null);
        cancelGesture();
      });
      await takeOver();

      expect(keptCount("one")).toBe(2);
      expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
      expect(useDialogStore.getState().menu).toBe(false);
      expect(useProjectStore.getState().away).toBe(EAway.TAKEN);
    });

    it("should keep what is changed while it is being kept too, before it answers", async () => {
      fake.onWrite = () => {
        fake.onWrite = null;
        add("c");
      };
      add("b");
      await takeOver();

      expect(keptCount("one")).toBe(3);
      expect(other.heard.at(-1)).toEqual({ kind: EWindowMessage.ANSWER, project: "one", to: "other", isKept: true });
    });

    it("should keep it again before it answers where the browser cleared it, which only this window has as it is", async () => {
      add("b");
      await keepProject();
      fake.clear();
      await takeOver();

      expect(keptCount("one")).toBe(2);
      expect(useProjectStore.getState()).toMatchObject({ id: "one", away: EAway.TAKEN });
    });

    it("should hold on to it when its last changes cannot be kept, and say so", async () => {
      fake.full = true;
      add("b");
      other.say({ kind: EWindowMessage.ASK, project: "one", from: "other" });
      await vi.waitFor(() => expect(other.heard).toContainEqual({ kind: EWindowMessage.ANSWER, project: "one", to: "other", isKept: false }));

      expect(useProjectStore.getState().away).toBeNull();
      fake.full = false;
    });

    it("should say nothing of a project it does not have", async () => {
      other.say({ kind: EWindowMessage.ASK, project: "two", from: "other" });
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(other.heard).toEqual([]);
    });
  });

  describe("whose project is taken without asking", () => {
    it("should leave it, and say so of changes that are only here", async () => {
      fake.full = true;
      add("b");
      await keepProject();
      locks.holdElsewhere(LOCK, true);
      await vi.waitFor(() => expect(useProjectStore.getState().away).toBe(EAway.UNKEPT));
      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.ELSEWHERE });

      expect(isLeavingUnsafe()).toBe(true);

      // What is only here is asked about before its tab is closed too.
      const closing = closeTab();

      await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Save Hud to a file first?"));
      useDialogStore.getState().answer(EAnswer.CANCEL);

      expect(await closing).toBe(false);

      const file = new FakeFileHandle("Hud.satd.json");

      vi.stubGlobal("showOpenFilePicker", vi.fn());
      vi.stubGlobal("showSaveFilePicker", vi.fn(async () => file));
      await saveLeftover();

      expect(file.writes).toBe(1);
      expect(useProjectStore.getState().away).toBe(EAway.TAKEN);
      expect(isLeavingUnsafe()).toBe(false);
      fake.full = false;
    });

    it("should not take what only shows for a change that is only here", async () => {
      const { background, camera, screen, restore, setBackground } = useViewStore.getState();

      setBackground({ ...background, kind: EBackground.CHECKERBOARD });
      setOnlyShown(() => {
        setOnlyShown(null);
        restore(screen, camera, background);
      });
      locks.holdElsewhere(LOCK, true);
      await vi.waitFor(() => expect(useProjectStore.getState().away).toBe(EAway.TAKEN));

      expect(useViewStore.getState().background).toEqual(background);
    });
  });

  it("should leave the file of its project to the window that has it, which may have changed the project since", async () => {
    useProjectStore.getState().attach(createProjectFile());
    add("b");
    await takeOver();

    expect(await closeTab()).toBe(true);
    expect(useDialogStore.getState().question).toBeNull();
  });

  describe("going on with its project again", () => {
    it("should have it as it was, with its history, when nothing changed it since", async () => {
      add("b");
      await takeOver();
      await goOnHere();

      expect(useProjectStore.getState().away).toBeNull();
      expect(isHeld("one")).toBe(true);
      expect(useDocumentStore.getState().history.past).toHaveLength(1);

      add("c");
      await keepProject();

      expect(keptCount("one")).toBe(3);
    });

    it("should be tied to the file the other window saved it to, which is no change of the project", async () => {
      add("b");
      await takeOver();
      await keepTie("one", toFileTie({ name: "hud.satd.json", text: "saved", modifiedAt: 1000, handle: null }, snapshotProject()));
      await goOnHere();

      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(useProjectStore.getState().file?.name).toBe("hud.satd.json");
      expect(isFileBehind()).toBe(false);
    });

    it("should have it as the other window left it otherwise", async () => {
      await takeOver();
      await writeProject("one", createProject(createDocument({ name: "Hud 2" })), 9000);
      await goOnHere();

      expect(useDocumentStore.getState().history.present.state).toMatchObject({ name: "Hud 2", textdraws: [] });

      add("c");
      await keepProject();

      expect(keptCount("one")).toBe(1);
    });

    it("should start a new project when the other window deleted it, and say so", async () => {
      await takeOver();
      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("one");
      other.say({ kind: EWindowMessage.GONE, project: "one" });
      await goOnHere();

      expect(useProjectStore.getState()).toMatchObject({ away: null });
      expect(useProjectStore.getState().id).not.toBe("one");
      expect(toasts.at(-1)?.description).toBe("Hud is no longer in this browser. It was deleted in another window.");
      expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["two"]);
    });

    it("should keep it again as it is here where the browser cleared it, which nobody deleted", async () => {
      add("b");

      const close = await takeOver();

      close();
      fake.clear();
      window.dispatchEvent(new Event("focus"));

      await vi.waitFor(() => expect(keptCount("one")).toBe(2));
      expect(useProjectStore.getState()).toMatchObject({ id: "one", away: null });
      expect(useDocumentStore.getState().history.past).toHaveLength(1);
      expect(toasts.map(({ description }) => description)).toEqual(["The storage of this browser was cleared while SATD was open. Hud is kept again, as it is in this window. This is gone: the project Menu."]);
    });

    it("should go on by itself as the user comes to it once the other window let go of it, and not before", async () => {
      const close = await takeOver();

      window.dispatchEvent(new Event("focus"));
      await new Promise(resolve => setTimeout(resolve, 20));

      expect(useProjectStore.getState().away).toBe(EAway.TAKEN);

      close();
      window.dispatchEvent(new Event("focus"));
      await vi.waitFor(() => expect(useProjectStore.getState().away).toBeNull());
    });

    it("should do nothing in a window that has its project", async () => {
      await goOnHere();

      expect(other.heard).toEqual([]);
    });
  });

  describe("opened onto a project another window has", () => {
    it("should show the project as it is kept, and not edit it", async () => {
      ["one", "two"].forEach(releaseProject);
      await vi.waitFor(() => expect(locks.held).toEqual([]));

      const close = locks.holdElsewhere(LOCK);

      await restoreSession();

      expect(useProjectStore.getState()).toMatchObject({ id: "one", away: EAway.ELSEWHERE, kept: null });
      expect(useDocumentStore.getState().history.present.state.name).toBe("Hud");

      // The tab goes for a new project, and the other window keeps its own.
      await closeTab();

      expect(useProjectStore.getState().away).toBeNull();
      expect(useTabsStore.getState().tabs.map(tab => tab.name)).toEqual(["Untitled"]);
      expect(locks.held).toContain(LOCK);

      close();
    });

    it("should have its own project back after a reload, whatever another window opened last", async () => {
      localStorage.setItem(PROJECT_STORAGE_KEY, "\"two\"");
      await restoreSession();

      expect(useProjectStore.getState().id).toBe("one");
      expect(readStorage(PROJECT_STORAGE_KEY, value => value, EStorageArea.WINDOW)).toBe("one");
    });
  });

  describe("what the windows share", () => {
    it("should list a project another window keeps, and take one out that is gone there", async () => {
      other.say({ kind: EWindowMessage.KEPT, summary: { id: "three", name: "Radar", count: 4, updatedAt: 3000 } });
      await vi.waitFor(() => expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["three", "one", "two"]));

      other.say({ kind: EWindowMessage.GONE, project: "two" });
      await vi.waitFor(() => expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["three", "one"]));

      expect(other.heard).toEqual([]);
    });

    it("should not take what is said of the project it edits itself", async () => {
      other.say({ kind: EWindowMessage.KEPT, summary: { id: "one", name: "Hud", count: 40, updatedAt: 3000 } });
      other.say({ kind: EWindowMessage.GONE, project: "one" });
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(useProjectStore.getState().projects.find(project => project.id === "one")?.count).toBe(1);
    });

    it("should tell the others what it keeps and what it deletes, and nothing of what only goes off its list, as what was cleared does", async () => {
      const two = useProjectStore.getState().projects.find(({ id }) => id === "two")!;

      add("b");
      await keepProject();
      useProjectStore.getState().forget("two");
      useProjectStore.getState().keep(two, null);
      await deleteInTurn("two");
      await vi.waitFor(() => expect(other.heard.at(-1)?.kind).toBe(EWindowMessage.GONE));

      expect(other.heard).toMatchObject([
        { kind: EWindowMessage.KEPT, summary: { id: "one", count: 2 } },
        { kind: EWindowMessage.KEPT, summary: { id: "two" } },
        { kind: EWindowMessage.GONE, project: "two" },
      ]);
    });

    it("should follow the game's files as another window reads or forgets them", async () => {
      other.say({ kind: EWindowMessage.GAME });
      await vi.waitFor(() => expect(followGame).toHaveBeenCalledOnce());
    });

    it("should follow the settings and the notices as they change in another window", () => {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...useSettingsStore.getState().settings, canvas: { ...useSettingsStore.getState().settings.canvas, nudge: 7 } }));
      window.dispatchEvent(Object.assign(new Event("storage"), { key: SETTINGS_STORAGE_KEY }));
      localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify([EOutlineReason.NO_GAME]));
      window.dispatchEvent(Object.assign(new Event("storage"), { key: NOTICES_STORAGE_KEY }));

      expect(useSettingsStore.getState().settings.canvas.nudge).toBe(7);
      expect(useNoticeStore.getState().dismissed.has(EOutlineReason.NO_GAME)).toBe(true);
    });
  });

  it("should have a project each of its tabs is of, and give it back as the tab is closed, which another window can then have", async () => {
    await switchProject("two");

    expect(isHeld("two")).toBe(true);
    expect(isHeld("one")).toBe(true);

    await closeTab("one");

    expect(isHeld("one")).toBe(false);
  });

  describe("asked for a project whose tab is not on", () => {
    /**
     * @description
     * Edit the project that is on, and go to the other
     *
     * @returns A promise that settles once the other shows
     */
    async function leaveAside(): Promise<void> {
      add("b");
      await switchProject("two");
    }

    it("should keep every change of it first, say so on its tab, and go on with the one that is on", async () => {
      await leaveAside();
      useDialogStore.getState().openSettings(ESettingsSection.CANVAS);
      await takeOver();

      expect(keptCount("one")).toBe(2);
      expect(findWork("one")?.project).toMatchObject({ away: EAway.TAKEN, kept: null });
      expect(useProjectStore.getState()).toMatchObject({ id: "two", away: null });
      expect(useDialogStore.getState().settings).toBe(true);
    });

    it("should hold on to it when its last changes cannot be kept", async () => {
      fake.full = true;
      await leaveAside();
      other.say({ kind: EWindowMessage.ASK, project: "one", from: "other" });

      await vi.waitFor(() => expect(other.heard).toContainEqual({ kind: EWindowMessage.ANSWER, project: "one", to: "other", isKept: false }));

      expect(findWork("one")?.project.away).toBeNull();

      fake.full = false;
    });

    it("should say of one that is taken without asking that its last changes are only here", async () => {
      fake.full = true;
      await leaveAside();
      await keepProject("one");
      locks.holdElsewhere(LOCK, true);

      await vi.waitFor(() => expect(findWork("one")?.project).toMatchObject({ away: EAway.UNKEPT, status: ESaveStatus.FAILED }));

      expect(isLeavingUnsafe()).toBe(true);

      fake.full = false;
    });

    it("should have it back with its history once the other window let go of it, as the user comes to this one", async () => {
      await leaveAside();

      const close = await takeOver();

      close();
      window.dispatchEvent(new Event("focus"));

      await vi.waitFor(() => expect(findWork("one")?.project.away).toBeNull());

      expect(findWork("one")?.document.history.past).toHaveLength(1);
      expect(isHeld("one")).toBe(true);
    });

    it("should give it back when its tab was closed while it was waited for", async () => {
      await leaveAside();

      const close = await takeOver();
      const { arrange, tabs } = useTabsStore.getState();

      window.dispatchEvent(new Event("focus"));
      arrange(tabs.filter(tab => tab.id !== "one"));
      close();

      await vi.waitFor(() => expect(locks.held).not.toContain(LOCK));

      expect(isHeld("one")).toBe(false);
    });

    it("should read it anew when the other window changed it, as it is gone to", async () => {
      await leaveAside();

      const close = await takeOver();

      await writeProject("one", createProject(createDocument({ name: "Hud 2" })), 9000);
      close();
      window.dispatchEvent(new Event("focus"));

      await vi.waitFor(() => expect(findWork("one")).toBeNull());
      await goToTab("one");

      expect(useDocumentStore.getState().history.present.state.name).toBe("Hud 2");
      expect(useProjectStore.getState().away).toBeNull();
    });

    it("should close its tab when the other window deleted it, and say so", async () => {
      await leaveAside();

      const close = await takeOver();

      fake.databases.get(DATABASE_NAME)?.get(PROJECTS_STORE)?.delete("one");
      other.say({ kind: EWindowMessage.GONE, project: "one" });
      close();
      window.dispatchEvent(new Event("focus"));

      await vi.waitFor(() => expect(useTabsStore.getState().tabs.map(tab => tab.id)).toEqual(["two"]));

      expect(toasts.at(-1)?.description).toBe("Hud is no longer in this browser. It was deleted in another window.");
    });

    it("should say so on the tab of one that was not read yet, and show where it is once it is gone to", async () => {
      await switchProject("two");
      await restoreSession();

      expect(findWork("one")).toBeNull();

      const close = await takeOver();

      expect(useTabsStore.getState().tabs.find(tab => tab.id === "one")?.isAway).toBe(true);

      await goToTab("one");

      expect(useProjectStore.getState()).toMatchObject({ id: "one", away: EAway.ELSEWHERE });

      close();
    });
  });
});
