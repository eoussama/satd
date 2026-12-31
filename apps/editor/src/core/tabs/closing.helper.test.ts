import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { createDocument } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { createProjectFile, FakeFileHandle } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { FakeLocks } from "../../test/locks.ts";
import { addToTab, openTabs, readKeptCount, readOnTab, readTabIds, readTabNames } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { DEFAULT_EDITOR_SETTINGS } from "../consts/settings.const.ts";
import { CLOSED_TABS_KEPT } from "../consts/tab.const.ts";
import { PROJECT_LOCK_PREFIX } from "../consts/window.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EAway } from "../enums/away.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { createProject } from "../project/project.helper.ts";
import { restoreSession, startProject } from "../project/session.helper.ts";
import { keepTie, toProjectFile } from "../project/tie.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { writeProject } from "../storage/projects.helper.ts";
import { isHeld, releaseProject } from "../window/hold.helper.ts";
import { canCloseTab, closeSavedTabs, closeTab, closeTabs, listBeside, listSaved, reopenTab } from "./closing.helper.ts";
import { goToTab } from "./going.helper.ts";
import { pinTab } from "./pin.helper.ts";
import { findWork } from "./work.helper.ts";



let fake: IFakeIndexedDb;
let locks: FakeLocks;
let toasts: Array<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Wait for the editor to ask something, and answer it
 *
 * @param title - What it asks
 * @param answer - The answer
 * @returns A promise that settles once it is answered
 */
async function reply(title: string, answer: (typeof EAnswer)[keyof typeof EAnswer]): Promise<void> {
  await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe(title));
  useDialogStore.getState().answer(answer);
}

describe("closing a tab", () => {
  beforeEach(async () => {
    fake = createFakeIndexedDb();
    locks = new FakeLocks();
    vi.stubGlobal("indexedDB", fake.factory);
    Object.defineProperty(navigator, "locks", { value: locks, configurable: true });
    ({ toasts, stop } = recordToasts());
    await openTabs("one", "two", "three");
  });

  afterEach(async () => {
    await keepProject();
    stop();
    ["one", "two", "three"].forEach(releaseProject);
    closeDatabase();
    Object.defineProperty(navigator, "locks", { value: undefined, configurable: true });
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should keep the project first, leave the next one on, and give the project back for other windows", async () => {
    addToTab("b");

    expect(await closeTab()).toBe(true);
    expect(readTabNames()).toEqual(["two", "three"]);
    expect(readOnTab()).toBe("two");
    expect(readKeptCount(fake, "one")).toBe(2);
    expect(isHeld("one")).toBe(false);
    expect(useProjectStore.getState().projects).toHaveLength(3);
  });

  it("should leave the one before on when it was the last of the strip, and the one that is on when it was another", async () => {
    await goToTab("three");
    await closeTab("one");

    expect([readOnTab(), ...readTabNames()]).toEqual(["three", "two", "three"]);

    await closeTab();

    expect([readOnTab(), ...readTabNames()]).toEqual(["two", "two"]);
  });

  it("should be told to a screen reader when another project goes on showing", async () => {
    await openTabs("one", "two");
    await closeTab("two");

    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("two closed");
  });

  it("should leave an empty project once there is no other, and nothing to close then", async () => {
    await closeTab("two");
    await closeTab("three");
    await closeTab();

    expect(readTabNames()).toEqual(["Untitled"]);
    expect(readTabIds()).toEqual([]);
    expect(canCloseTab()).toBe(false);
    expect(await closeTab()).toBe(false);

    // The one that goes leaves its name to the one that comes.
    addToTab("b");
    await closeTab();

    expect(readTabNames()).toEqual(["Untitled"]);
    expect(readTabIds()).toEqual([]);
  });

  it("should close an empty project nobody touched without a trace", async () => {
    startProject();
    await closeTab();

    expect(readTabNames()).toEqual(["one", "two", "three"]);
    expect(useTabsStore.getState().closed).toEqual([]);
  });

  it("should close every other, and stop at one that is to stay", async () => {
    await goToTab("two");
    useProjectStore.getState().attach(createProjectFile());
    addToTab("b");
    await goToTab("three");

    const closing = closeTabs(listBeside(() => true));

    await reply("Save the changes to hud.satd.json?", EAnswer.CANCEL);
    await closing;

    expect(readTabNames()).toEqual(["two", "three"]);

    const again = closeTabs(listBeside(() => true));

    await reply("Save the changes to hud.satd.json?", EAnswer.ALTERNATIVE);
    await again;

    expect(readTabNames()).toEqual(["three"]);
  });

  it("should close those on either side of the one that is on, each in the order they stand", async () => {
    await goToTab("two");

    expect(listBeside((place, on) => place < on)).toEqual(["one"]);
    expect(listBeside((place, on) => place > on)).toEqual(["three"]);

    await closeTabs(listBeside((place, on) => place > on));

    expect(readTabNames()).toEqual(["one", "two"]);
  });

  it("should leave a pinned one where it is, whatever closes the others, until it is unpinned", async () => {
    pinTab("two", true);

    expect(canCloseTab("two")).toBe(false);
    await expect(closeTab("two")).resolves.toBe(false);

    await closeTabs(listBeside(() => true));

    expect(readTabNames()).toEqual(["two", "one"]);

    await goToTab("two");

    expect(canCloseTab()).toBe(false);

    pinTab("two", false);
    await closeTab("two");

    expect(readTabNames()).toEqual(["one"]);
  });

  describe("those that are saved", () => {
    it("should be closed without a question, the one that is on last, and those left alone that one would be asked for", async () => {
      await goToTab("two");
      useProjectStore.getState().attach(createProjectFile());
      addToTab("b");
      await goToTab("one");

      expect(listSaved()).toEqual(["three", "one"]);

      await closeSavedTabs();

      expect(useDialogStore.getState().question).toBeNull();
      expect(readTabNames()).toEqual(["two"]);
      expect(readOnTab()).toBe("two");
    });

    it("should be those too whose last change the browser is about to keep, which is kept first", async () => {
      addToTab("b");

      expect(listSaved()).toContain("one");

      await closeSavedTabs();

      expect(readKeptCount(fake, "one")).toBe(2);
      expect(readTabNames()).toEqual(["Untitled"]);
    });

    it("should leave one whose last change turns out to have no room, and ask nothing of it", async () => {
      addToTab("b");
      fake.full = true;

      expect(listSaved()).toContain("one");

      await closeSavedTabs();

      expect(useDialogStore.getState().question).toBeNull();
      expect(readTabNames()).toEqual(["one"]);

      fake.full = false;
    });

    it("should be none of the pinned ones, and nothing where only an empty project is open", async () => {
      ["one", "two", "three"].forEach(id => pinTab(id, true));

      expect(listSaved()).toEqual([]);

      ["one", "two", "three"].forEach(id => pinTab(id, false));
      await closeSavedTabs();

      expect(readTabNames()).toEqual(["Untitled"]);
      expect(listSaved()).toEqual([]);
    });
  });

  it("should pass over one that can no longer be read as it looks for what to show", async () => {
    (fake.databases.get("satd")?.get("projects") as Map<string, unknown>).delete("two");
    await closeTab();

    expect(readTabNames()).toEqual(["three"]);
    expect(readOnTab()).toBe("three");
  });

  it("should close a tab once, however often it is asked to while it is", async () => {
    addToTab("b");

    expect(await Promise.all([closeTab(), closeTab()])).toEqual([true, false]);
    expect(readTabNames()).toEqual(["two", "three"]);
  });

  describe("over work that would be lost", () => {
    it("should ask about a file that is behind, whichever tab is on, and stay when the answer is to cancel", async () => {
      useProjectStore.getState().attach(createProjectFile());
      addToTab("b");
      await goToTab("two");

      const closing = closeTab("one");

      await reply("Save the changes to hud.satd.json?", EAnswer.CANCEL);

      expect(await closing).toBe(false);
      expect(readTabNames()).toEqual(["one", "two", "three"]);
      expect(readOnTab()).toBe("two");
    });

    it("should ask nothing about it when the settings have the editor not ask", async () => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });
      useProjectStore.getState().attach(createProjectFile());
      addToTab("b");

      expect(await closeTab()).toBe(true);
    });

    it("should save the file of the project that is closed, and not of the one that is on", async () => {
      const saved = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
      useProjectStore.getState().attach(createProjectFile({ name: "one.satd.json" }));
      addToTab("b");
      await goToTab("two");

      const closing = closeTab("one");

      await reply("Save the changes to one.satd.json?", EAnswer.CONFIRM);

      expect(await closing).toBe(true);
      expect(saved).toHaveBeenCalledOnce();
      expect(useProjectStore.getState().file).toBeNull();
      expect(toasts.at(-1)?.description).toBe("Saved to one.satd.json");
    });

    it("should ask about changes the browser could not keep, whatever the settings say", async () => {
      useSettingsStore.getState().setEditor({ confirmations: { ...DEFAULT_EDITOR_SETTINGS.confirmations, [EConfirmation.LEAVE_FILE]: false } });
      fake.full = true;
      addToTab("b");

      const closing = closeTab();

      await reply("Save one to a file first?", EAnswer.CANCEL);

      expect(await closing).toBe(false);
      expect(readOnTab()).toBe("one");

      const again = closeTab();

      await reply("Save one to a file first?", EAnswer.ALTERNATIVE);

      expect(await again).toBe(true);
      expect(readKeptCount(fake, "one")).toBe(1);

      fake.full = false;
    });

    it("should lose nothing that is done while the next one is read", async () => {
      const unsubscribe = useTabsStore.subscribe(({ going }) => {
        if (going === "two") {
          unsubscribe();
          addToTab("late");
        }
      });

      expect(await closeTab()).toBe(true);
      expect(readOnTab()).toBe("two");
      expect(readKeptCount(fake, "one")).toBe(2);
    });
  });

  it("should stay with what is done while the next one is read when the browser can no longer keep it", async () => {
    const unsubscribe = useTabsStore.subscribe(({ going }) => {
      if (going === "two") {
        unsubscribe();
        fake.full = true;
        addToTab("late");
      }
    });

    expect(await closeTab()).toBe(false);
    expect(readOnTab()).toBe("two");
    expect(readTabNames()).toEqual(["one", "two", "three"]);
    expect(findWork("one")?.document.history.present.state.textdraws).toHaveLength(2);

    fake.full = false;
  });

  it("should leave one closed that is closed while it is read to be gone to", async () => {
    const going = goToTab("two");

    await closeTab("two");

    expect(useTabsStore.getState().going).toBeNull();
    expect(await going).toBe(false);
    expect(readTabNames()).toEqual(["one", "three"]);
    expect(readOnTab()).toBe("one");
    expect(isHeld("two")).toBe(false);
  });

  it("should give one back that was asked for of other windows as its tab was closed", async () => {
    await writeProject("four", createProject(createDocument({ name: "four" })), 2000);
    useTabsStore.getState().arrange([...useTabsStore.getState().tabs, { id: "four", name: "four", work: null, isAway: true, isBehind: false, isNew: false, isPinned: false }]);

    const going = goToTab("four");

    useTabsStore.getState().arrange(useTabsStore.getState().tabs.filter(tab => tab.id !== "four"));

    expect(await going).toBe(false);
    expect(isHeld("four")).toBe(false);
  });

  describe("and opening it again", () => {
    it("should have it back in its place with its history, the one closed last first", async () => {
      await goToTab("two");
      addToTab("b");
      await closeTab();
      await closeTab("three");
      await reopenTab();

      expect(readTabNames()).toEqual(["one", "three"]);

      await reopenTab();

      expect(readTabNames()).toEqual(["one", "two", "three"]);
      expect(readOnTab()).toBe("two");
      expect(isHeld("two")).toBe(true);

      useDocumentStore.getState().undo();

      expect(readTabIds()).toEqual(["a"]);
      expect(await reopenTab()).toBe(false);
    });

    it("should have two back for two that are asked for at once", async () => {
      await closeTab("two");
      await closeTab("three");

      expect(await Promise.all([reopenTab(), reopenTab(), reopenTab()])).toEqual([true, true, false]);
      expect(readTabNames()).toEqual(["one", "two", "three"]);
      expect(readOnTab()).toBe("two");
    });

    it("should have it as the browser keeps it when another window changed it since", async () => {
      addToTab("b");
      await closeTab();
      await writeProject("one", createProject(createDocument({ name: "one more" })), Date.now() + 5000);
      await reopenTab();

      expect(readTabNames()).toEqual(["one more", "two", "three"]);
      expect(useDocumentStore.getState().history.past).toEqual([]);
    });

    it("should ask about one another window has by now, and leave it to be opened again when the answer is no", async () => {
      await closeTab();

      const close = locks.holdElsewhere(`${PROJECT_LOCK_PREFIX}one`);
      const opening = reopenTab();

      await reply("one is open in another window", EAnswer.CANCEL);

      expect(await opening).toBe(false);
      expect(useTabsStore.getState().closed.map(tab => tab.id)).toEqual(["one"]);

      close();
    });

    it("should say that one is gone that was deleted since, and go on to the one closed before it", async () => {
      await closeTab("one");
      await closeTab("two");
      (fake.databases.get("satd")?.get("projects") as Map<string, unknown>).delete("two");
      // The window that deleted it said so.
      useProjectStore.getState().forget("two");

      expect(await reopenTab()).toBe(false);
      expect(toasts.at(-1)?.description).toBe("two could not be opened. This browser no longer keeps it.");

      expect(await reopenTab()).toBe(true);
      expect(readOnTab()).toBe("one");
    });

    it("should have back what the browser cleared before anyone looked, and have it kept again", async () => {
      addToTab("b");
      await closeTab();
      fake.clear();

      expect(await reopenTab()).toBe(true);
      expect(readOnTab()).toBe("one");
      expect(readTabIds()).toEqual(["a", "b"]);
      expect(readKeptCount(fake, "one")).toBe(2);
    });

    it("should have back what the browser could not keep and the user closed without, while this window has it", async () => {
      fake.full = true;
      addToTab("b");

      const closing = closeTab();

      await reply("Save one to a file first?", EAnswer.ALTERNATIVE);
      await closing;
      await reopenTab();

      expect(readTabIds()).toEqual(["a", "b"]);

      fake.full = false;
    });

    it("should have it without the file it was saved to when another project was saved to that meanwhile", async () => {
      const file = { name: "hud.satd.json", handle: new FakeFileHandle("hud.satd.json").asHandle(), modifiedAt: 1, text: "", content: "" };

      useProjectStore.getState().attach(toProjectFile(file));
      await keepTie("one", file);
      await closeTab();
      await keepTie("two", file);
      await reopenTab();

      expect(readOnTab()).toBe("one");
      expect(useProjectStore.getState().file).toBeNull();
    });

    it("should be possible after a reload, without the history", async () => {
      addToTab("b");
      await closeTab();
      await restoreSession();

      expect(readTabNames()).toEqual(["two", "three"]);

      await reopenTab();

      expect(readTabNames()).toEqual(["one", "two", "three"]);
      expect(readTabIds()).toEqual(["a", "b"]);
    });

    it("should keep nothing of a project another window went on with, which is read anew", async () => {
      useProjectStore.getState().leave(EAway.TAKEN);
      await closeTab();

      expect(useTabsStore.getState().closed[0]).toMatchObject({ id: "one", work: null });
    });

    it("should hold on to a few, however many are opened and closed", async () => {
      for (let turn = 0; turn < CLOSED_TABS_KEPT + 3; turn++) {
        startProject();
        addToTab("a");
        await closeTab();
      }

      expect(useTabsStore.getState().closed).toHaveLength(CLOSED_TABS_KEPT);
      expect(readTabNames()).toEqual(["one", "two", "three"]);
      expect(locks.held).toHaveLength(3);
    });
  });
});
