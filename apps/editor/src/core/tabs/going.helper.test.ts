import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { addToTab, openTabs, readOnTab, readTabIds, readTabNames } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { PROJECT_STORAGE_KEY } from "../consts/storage-prefix.const.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { EAway } from "../enums/away.enum.ts";
import { EBackground } from "../enums/background.enum.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { startProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writePicture } from "../storage/pictures.helper.ts";
import { isHeld, releaseProject } from "../window/hold.helper.ts";
import { closeTab, reopenTab } from "./closing.helper.ts";
import { addTab, goToPlace, goToTab, readPlace, stepTab } from "./going.helper.ts";
import { moveTab } from "./pin.helper.ts";
import { readTabs } from "./record.helper.ts";
import { findWork } from "./work.helper.ts";



let fake: IFakeIndexedDb;
let locks: FakeLocks;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Read the records of the projects the browser keeps, to change them behind the back of the editor
 *
 * @returns The records, by the ids of the projects
 */
function records(): Map<string, unknown> {
  return fake.databases.get("satd")?.get("projects") as Map<string, unknown>;
}

describe("going from tab to tab", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    locks = new FakeLocks();
    vi.stubGlobal("indexedDB", fake.factory);
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 640, height: 448 })));
    Object.defineProperty(navigator, "locks", { value: locks, configurable: true });
    ({ toasts, stop } = recordToasts());
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    stop();
    ["one", "two", "three", "four"].forEach(releaseProject);
    closeDatabase();
    Object.defineProperty(navigator, "locks", { value: undefined, configurable: true });
    vi.unstubAllGlobals();
  });

  it("should read a project the first time it is gone to, and not before, and keep the one that is left with its tab", async () => {
    addToTab("b");

    expect(findWork("two")).toBeNull();
    expect(isHeld("two")).toBe(true);

    expect(await goToTab("two")).toBe(true);

    expect(readOnTab()).toBe("two");
    expect(readTabIds()).toEqual(["a"]);
    expect(findWork("one")?.document.history.past).toHaveLength(1);
    expect(findWork("three")).toBeNull();
  });

  it("should show one the window has at once, with its history, its selection and its camera, and ask nothing of the browser", async () => {
    addToTab("b");
    useDocumentStore.getState().select(["b"]);
    useViewStore.getState().panBy({ x: 50, y: 20 });

    const { camera } = useViewStore.getState();

    await goToTab("two");
    records().clear();
    void goToTab("one");

    expect(readOnTab()).toBe("one");
    expect(readTabIds()).toEqual(["a", "b"]);
    expect(useDocumentStore.getState().selection).toEqual(["b"]);
    expect(useViewStore.getState().camera).toEqual(camera);

    useDocumentStore.getState().undo();

    expect(readTabIds()).toEqual(["a"]);
  });

  it("should never have an undo reach into another project", async () => {
    addToTab("b");
    await goToTab("two");
    addToTab("c");
    await goToTab("one");
    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    await goToTab("two");

    expect(readTabIds()).toEqual(["a", "c"]);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();

    expect(readTabIds()).toEqual(["a"]);
  });

  it("should note which is on for the next time the window opens", async () => {
    await goToTab("three");

    expect(localStorage.getItem(PROJECT_STORAGE_KEY)).toBe("\"three\"");
    expect(readTabs().tabs.map(tab => tab.id)).toEqual(["one", "two", "three"]);
  });

  it("should do nothing for the one that is on, and for one that is not open", async () => {
    const { history } = useDocumentStore.getState();

    expect(await goToTab("one")).toBe(true);
    expect(await goToTab("none")).toBe(false);
    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should go where the user went last, whatever is read first", async () => {
    const [second, third] = [goToTab("two"), goToTab("three")];

    expect(useTabsStore.getState().going).toBe("three");
    expect(await Promise.all([second, third])).toEqual([false, true]);
    expect(readOnTab()).toBe("three");
    expect(useTabsStore.getState().going).toBeNull();

    const back = goToTab("two");

    void goToTab("one");
    void goToTab("three");
    await back;

    expect(readOnTab()).not.toBe("two");
  });

  it("should go to the tab at a place, to the next and to the one before, and around at the ends", async () => {
    await goToPlace(2);

    expect([readOnTab(), readPlace()]).toEqual(["three", 2]);

    await stepTab(1);

    expect(readOnTab()).toBe("one");

    await stepTab(-1);
    await stepTab(-1);

    expect(readOnTab()).toBe("two");
    expect(await goToPlace(7)).toBe(false);
  });

  it("should count on from the one that is being read, for whoever goes on faster than it is", async () => {
    void stepTab(1);
    await stepTab(1);

    expect(readOnTab()).toBe("three");
  });

  it("should put a tab at another place and note it, with the one that is on still on", async () => {
    moveTab("one", 2);

    expect(readTabNames()).toEqual(["two", "three", "one"]);
    expect(readOnTab()).toBe("one");
    expect(readTabs().tabs.map(tab => tab.id)).toEqual(["two", "three", "one"]);

    const { tabs } = useTabsStore.getState();

    moveTab("one", 2);
    moveTab("none", 0);

    expect(useTabsStore.getState().tabs).toBe(tabs);
  });

  it("should open a project behind the one that is on, once", async () => {
    addTab("four", "Four");
    addTab("four", "Four");
    addTab("one", "One");

    expect(readTabNames()).toEqual(["one", "two", "three", "Four"]);
    expect(readOnTab()).toBe("one");
  });

  it("should open one whose tab was closed behind the one that is on with its history, unless the browser keeps another version by now", async () => {
    addToTab("b");
    await closeTab();
    addTab("one", "one");

    expect(readOnTab()).toBe("two");
    expect(findWork("one")?.document.history.past).toHaveLength(1);

    await closeTab("one");
    useProjectStore.getState().keep({ id: "one", name: "one", count: 1, updatedAt: Date.now() + 5000 }, null);
    addTab("one", "one");

    expect(findWork("one")).toBeNull();
  });

  it("should take the tab of a project away that is gone from the browser or cannot be read, say so, and stay", async () => {
    records().delete("two");
    records().set("three", { ...records().get("three") as object, project: "{" });

    expect(await goToTab("two")).toBe(false);
    expect(await goToTab("three")).toBe(false);
    expect(readTabNames()).toEqual(["one"]);
    expect(readOnTab()).toBe("one");
    expect(toasts.map(toast => toast.description)).toEqual(["two could not be opened. This browser no longer keeps it.", expect.stringContaining("three could not be opened.")]);
    expect(isHeld("three")).toBe(false);
  });

  it("should leave the tab of one that could not be read this time, to be gone to another time", async () => {
    closeDatabase();
    fake.refused = new DOMException("No.", "SecurityError");

    expect(await goToTab("two")).toBe(false);
    expect(readTabNames()).toEqual(["one", "two", "three"]);

    fake.refused = null;

    expect(await goToTab("two")).toBe(true);
  });

  it("should show one another window has as it is kept, and not edit it here", async () => {
    releaseProject("two");
    await vi.waitFor(() => expect(locks.held).not.toContain(`${PROJECT_LOCK_PREFIX}two`));

    const close = locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}two`);

    await goToTab("two");

    expect(useProjectStore.getState()).toMatchObject({ id: "two", away: EAway.ELSEWHERE, kept: null });

    close();
  });

  it("should show an empty project nobody touched after a reload as one", async () => {
    startProject();

    const id = readOnTab();

    await goToTab("one");
    useTabsStore.getState().change(id, { work: null, isNew: true, isPinned: false });
    await goToTab(id);

    expect(readTabNames().at(-1)).toBe("Untitled");
    expect(readTabIds()).toEqual([]);
    expect(toasts).toEqual([]);
  });

  it("should have the picture of each project behind it, and none of another", async () => {
    await writePicture("two", { name: "server.png", type: "image/png", bytes: Uint8Array.from([1]) });
    await goToTab("two");
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0 });
    usePictureStore.getState().show({ name: "server.png", width: 1, height: 1, image: {} as CanvasImageSource });
    await goToTab("one");

    expect(usePictureStore.getState().picture).toBeNull();

    void goToTab("two");

    expect(usePictureStore.getState().picture?.name).toBe("server.png");
  });

  it("should read the picture again of one whose tab was closed and is opened again", async () => {
    await writePicture("two", { name: "server.png", type: "image/png", bytes: Uint8Array.from([1]) });
    await goToTab("two");
    useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0 });
    await closeTab();
    await reopenTab();

    await vi.waitFor(() => expect(usePictureStore.getState().picture?.name).toBe("server.png"));
  });
});
