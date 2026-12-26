import type { MockInstance } from "vitest";

import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IToastRecording } from "../../test/toasts.ts";
import type { FakeWorker } from "../../test/workers.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { createProjectFile } from "../../test/file.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { leaveFor } from "../../test/tabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { FakeContainer } from "../../test/workers.ts";
import { HELD_MESSAGE, SERVE_MESSAGE, TAKE_OVER_MESSAGE, UPDATE_LOOK_INTERVAL } from "../consts/worker.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EOfflineStatus } from "../enums/offline-status.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { isLeavingUnsafe, keepProject } from "../project/autosave.helper.ts";
import { startProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { reloadIntoUpdate, watchWorker } from "./worker.helper.ts";



let container: FakeContainer;
let recording: IToastRecording;
let stop: () => void;

/**
 * @description
 * Wait for what the browser answers later to have been answered
 *
 * @returns A promise that settles once every answer that was due has come
 */
async function settle(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve));
}

describe("the service worker of the editor", () => {
  beforeEach(() => {
    container = new FakeContainer();
    recording = recordToasts();
    stop = () => {};
    vi.stubEnv("PROD", true);
    vi.stubGlobal("navigator", { serviceWorker: container });
  });

  afterEach(() => {
    stop();
    recording.stop();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe("as the editor opens", () => {
    it("should be registered from beside the page", async () => {
      stop = watchWorker();
      await settle();

      expect(container.registered).toEqual(["./sw.js"]);
    });

    it("should not be registered in a build that is not the published one", async () => {
      vi.stubEnv("PROD", false);
      stop = watchWorker();
      await settle();

      expect(container.registered).toEqual([]);
      expect(useAppStore.getState().offline).toBe(EOfflineStatus.NONE);
    });

    it("should say that the browser keeps the editor once the first worker serves the page, in a toast the first time", async () => {
      stop = watchWorker();
      await settle();
      container.registration.begin();
      container.registration.finish();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.NONE);
      expect(recording.toasts).toEqual([]);

      container.registration.activate();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY);
      expect(recording.toasts.map(toast => [toast.description, toast.type])).toEqual([["SATD now works with no network", "info"]]);
    });

    it("should be asked to serve a page the browser loaded past it, so that a new version waits for that page too", async () => {
      const worker = container.serve();

      container.controller = null;
      stop = watchWorker();
      await settle();

      expect(worker.messages).toEqual([SERVE_MESSAGE]);
    });

    it("should be asked nothing by a page it serves already", async () => {
      const worker = container.serve();

      stop = watchWorker();
      await settle();

      expect(worker.messages).toEqual([]);
    });

    it("should say so with no toast on every visit after the first", async () => {
      container.serve();
      stop = watchWorker();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY);
      expect(recording.toasts).toEqual([]);
    });
  });

  describe("a new version", () => {
    /**
     * @description
     * Have the window be hidden or come back, and tell the document
     *
     * @param state - Whether the window shows
     */
    const show = (state: DocumentVisibilityState): void => {
      vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
      document.dispatchEvent(new Event("visibilitychange"));
    };

    afterEach(() => {
      vi.restoreAllMocks();
      vi.useRealTimers();
    });

    it("should be looked for as the editor opens, on every visit after the first", async () => {
      container.serve();
      stop = watchWorker();
      await settle();

      expect(container.registration.updates).toBe(1);
    });

    it("should not be looked for on the first visit, when the worker was only just fetched", async () => {
      stop = watchWorker();
      await settle();
      container.registration.begin();
      container.registration.finish();
      container.registration.activate();
      await settle();

      expect(container.registration.updates).toBe(0);
    });

    it("should be said to wait once it is installed beside the worker that serves the page", async () => {
      container.serve();
      stop = watchWorker();
      await settle();
      container.registration.begin();

      expect(useAppStore.getState().update).toBe(false);

      container.registration.finish();

      expect(useAppStore.getState().update).toBe(true);
      expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY);
    });

    it("should be said to wait when it was found on an earlier visit, and waits as the editor opens", async () => {
      container.serve();
      container.registration.begin();
      container.registration.finish();
      stop = watchWorker();
      await settle();

      expect(useAppStore.getState().update).toBe(true);
    });

    it("should be said to wait when it was being installed as the editor opened", async () => {
      container.serve();
      container.registration.begin();
      stop = watchWorker();
      await settle();
      container.registration.finish();

      expect(useAppStore.getState().update).toBe(true);
    });

    it("should not be what the first worker is taken for, installed or about to serve the page", async () => {
      container.registration.begin();
      container.registration.finish();
      stop = watchWorker();
      await settle();

      expect(useAppStore.getState().update).toBe(false);

      container.registration.activate();
      container.registration.begin();
      container.registration.fail();
      await settle();

      expect(useAppStore.getState().update).toBe(false);
    });

    it("should be looked for and not found with no network, and nothing said", async () => {
      container.serve();
      container.registration.unreachable = true;
      stop = watchWorker();
      await settle();

      expect(container.registration.updates).toBe(1);
      expect(useAppStore.getState()).toMatchObject({ offline: EOfflineStatus.READY, update: false });
      expect(recording.toasts).toEqual([]);
    });

    it("should be looked for again when the window comes back after a long time, and not before", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      container.serve();
      stop = watchWorker();
      await settle();

      show("hidden");
      vi.setSystemTime(Date.now() + UPDATE_LOOK_INTERVAL - 1);
      show("visible");

      expect(container.registration.updates).toBe(1);

      show("hidden");
      vi.setSystemTime(Date.now() + 1);

      expect(container.registration.updates).toBe(1);

      show("visible");

      expect(container.registration.updates).toBe(2);

      show("hidden");
      show("visible");

      expect(container.registration.updates).toBe(2);
    });

    it("should be looked for each time the window comes back until the server answers, when there was no network", async () => {
      container.serve();
      container.registration.unreachable = true;
      stop = watchWorker();
      await settle();

      show("hidden");
      show("visible");
      await settle();

      expect(container.registration.updates).toBe(2);

      container.registration.unreachable = false;
      show("hidden");
      show("visible");
      await settle();
      show("hidden");
      show("visible");

      expect(container.registration.updates).toBe(3);
    });

    it("should be looked for when the window comes back long after the first visit began", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      stop = watchWorker();
      await settle();
      container.serve();
      await settle();

      vi.setSystemTime(Date.now() + UPDATE_LOOK_INTERVAL);
      show("visible");

      expect(container.registration.updates).toBe(1);
    });

    it("should not be looked for once the worker is no longer watched", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      container.serve();
      stop = watchWorker();
      await settle();
      stop();

      vi.setSystemTime(Date.now() + UPDATE_LOOK_INTERVAL);
      show("visible");

      expect(container.registration.updates).toBe(1);
    });
  });

  describe("reloading into a new version", () => {
    let reload: MockInstance;
    let fake: IFakeIndexedDb;

    /**
     * @description
     * Open the editor on a visit after the first, and have a new version come to wait behind the worker that serves the page
     *
     * @returns The worker that waits
     */
    const wait = async (): Promise<FakeWorker> => {
      container.serve();
      stop = watchWorker();
      await settle();
      container.registration.begin();
      container.registration.finish();

      return container.registration.waiting as FakeWorker;
    };

    /**
     * @description
     * Tie the project to a file, and edit the project so that the file is behind
     */
    const leaveFileBehind = (): void => {
      useProjectStore.getState().attach(createProjectFile());
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
    };

    beforeEach(() => {
      reload = vi.spyOn(window.location, "reload").mockImplementation(() => {});
      fake = createFakeIndexedDb();
      vi.stubGlobal("indexedDB", fake.factory);
      startProject("one");
    });

    afterEach(async () => {
      await keepProject();
      closeDatabase();
      vi.restoreAllMocks();
    });

    it("should be offered once, in a toast, however many versions come to wait", async () => {
      await wait();
      container.registration.begin();
      container.registration.finish();

      expect(recording.toasts.map(toast => [toast.description, toast.type, toast.actionProps?.children])).toEqual([["A new version of SATD is ready", "info", "Reload"]]);
    });

    it("should be offered as the editor opens when the new version waits from an earlier visit", async () => {
      container.serve();
      container.registration.begin();
      container.registration.finish();
      stop = watchWorker();
      await settle();

      expect(recording.toasts.map(toast => toast.description)).toEqual(["A new version of SATD is ready"]);
    });

    it("should ask the worker that waits to take over, and reload the page only once it has", async () => {
      const waiting = await wait();

      recording.toasts[0]?.actionProps?.onClick();
      await settle();

      expect(waiting.messages).toEqual([TAKE_OVER_MESSAGE]);
      expect(reload).not.toHaveBeenCalled();

      container.registration.activate();

      expect(reload).toHaveBeenCalledTimes(1);
    });

    it("should not reload the page when the first worker comes to serve it", async () => {
      stop = watchWorker();
      await settle();
      container.registration.begin();
      container.registration.finish();
      container.registration.activate();
      await settle();

      expect(reload).not.toHaveBeenCalled();
    });

    it("should not reload the page when a new version takes over and nobody asked for it here", async () => {
      await wait();
      container.registration.activate();
      await settle();

      expect(reload).not.toHaveBeenCalled();
    });

    it("should stay as it is when the worker says another window is open, and say why", async () => {
      const waiting = await wait();

      await reloadIntoUpdate();
      container.tell(HELD_MESSAGE);

      expect(waiting.messages).toEqual([TAKE_OVER_MESSAGE]);
      expect(recording.toasts.at(-1)).toMatchObject({ description: "SATD is open in another tab or window. Close it there, then reload.", type: "error" });

      // Nothing asks for a reload anymore, whatever worker takes over from here on.
      container.registration.activate();

      expect(reload).not.toHaveBeenCalled();
    });

    it("should ask the worker again from the toast that said why, once the other window is closed", async () => {
      const waiting = await wait();

      await reloadIntoUpdate();
      container.tell(HELD_MESSAGE);
      recording.toasts.at(-1)?.actionProps?.onClick();
      await settle();

      expect(waiting.messages).toEqual([TAKE_OVER_MESSAGE, TAKE_OVER_MESSAGE]);

      container.registration.activate();

      expect(reload).toHaveBeenCalledTimes(1);
    });

    it("should do nothing about any other message of the worker", async () => {
      await wait();
      container.tell("satd:anything");

      expect(recording.toasts).toHaveLength(1);
    });

    it("should reload the page as it is when no worker waits", async () => {
      container.serve();
      stop = watchWorker();
      await settle();
      await reloadIntoUpdate();

      expect(reload).toHaveBeenCalledTimes(1);
    });

    it("should settle the file of the project first, and stay when the user stops there", async () => {
      const waiting = await wait();

      leaveFileBehind();

      const reloading = reloadIntoUpdate();

      await vi.waitFor(() => expect(useDialogStore.getState().question?.title).toBe("Save the changes to hud.satd.json?"));

      useDialogStore.getState().answer(EAnswer.CANCEL);
      await reloading;
      container.registration.activate();

      expect(waiting.messages).toEqual([]);
      expect(reload).not.toHaveBeenCalled();
      expect(useProjectStore.getState().file?.name).toBe("hud.satd.json");
    });

    it("should keep what the browser has yet to keep of the project before the worker is asked", async () => {
      const waiting = await wait();

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      await reloadIntoUpdate();

      expect(fake.writes).toBe(1);
      expect(waiting.messages).toEqual([TAKE_OVER_MESSAGE]);
    });

    it("should not have the browser ask again about a file the user chose to leave behind, which the project stays tied to", async () => {
      await wait();
      leaveFileBehind();

      const reloading = reloadIntoUpdate();

      await vi.waitFor(() => expect(useDialogStore.getState().question).not.toBeNull());
      useDialogStore.getState().answer(EAnswer.ALTERNATIVE);
      await reloading;

      expect(isLeavingUnsafe()).toBe(false);

      container.registration.activate();

      expect(reload).toHaveBeenCalledTimes(1);
      expect(useProjectStore.getState().file?.name).toBe("hud.satd.json");
    });

    it("should not reload over a project the browser could not keep and no file has, and say so", async () => {
      const waiting = await wait();

      fake.full = true;
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      await reloadIntoUpdate();
      container.registration.activate();

      expect(useProjectStore.getState().status).toBe(ESaveStatus.FAILED);
      expect(waiting.messages).toEqual([]);
      expect(reload).not.toHaveBeenCalled();
      expect(recording.toasts.at(-1)).toMatchObject({ description: "SATD was not reloaded. This browser could not keep the project: save it to a file first.", type: "error", actionProps: { children: "Save to a file" } });
    });

    it("should not reload over one that is on another tab either, and say which it is", async () => {
      const waiting = await wait();

      fake.full = true;
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      leaveFor(createDocument({ name: "Menu" }));
      await reloadIntoUpdate();

      expect(waiting.messages).toEqual([]);
      expect(recording.toasts.at(-1)?.description).toBe("SATD was not reloaded. This browser could not keep Untitled: save it to a file first.");
    });

    it("should reload over a project the browser could not keep once a file has it as it is", async () => {
      const waiting = await wait();

      fake.full = true;
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
      useProjectStore.getState().attach(createProjectFile());
      await reloadIntoUpdate();

      expect(waiting.messages).toEqual([TAKE_OVER_MESSAGE]);
    });

    it("should not reload once the worker is no longer watched", async () => {
      await wait();
      await reloadIntoUpdate();
      stop();
      container.registration.activate();

      expect(reload).not.toHaveBeenCalled();
    });
  });

  describe("when the browser keeps nothing", () => {
    it("should say so in the store and nowhere else when the worker is refused", async () => {
      container.refused = new Error("The operation is insecure.");
      stop = watchWorker();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.FAILED);
      expect(recording.toasts).toEqual([]);
    });

    it("should say so in a browser that has no service workers", async () => {
      vi.stubGlobal("navigator", {});
      stop = watchWorker();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.FAILED);
      expect(recording.toasts).toEqual([]);
    });

    it("should say so when registering hands back nothing", async () => {
      container.blocked = true;
      stop = watchWorker();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.FAILED);
    });

    it("should say so when the first worker fails to be installed", async () => {
      stop = watchWorker();
      await settle();
      container.registration.begin();
      container.registration.fail();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.FAILED);
      expect(recording.toasts).toEqual([]);
    });

    it("should say so when the first worker was already being installed and fails", async () => {
      container.registration.begin();
      stop = watchWorker();
      await settle();
      container.registration.fail();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.FAILED);
    });

    it("should say that it keeps the editor again once a later worker serves the page", async () => {
      stop = watchWorker();
      await settle();
      container.registration.begin();
      container.registration.fail();
      container.serve();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY);
    });

    it("should go on saying that the browser keeps the editor when a later worker fails to be installed", async () => {
      container.serve();
      stop = watchWorker();
      await settle();
      container.registration.begin();
      container.registration.fail();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY);
    });
  });

  describe("once it is no longer watched", () => {
    it("should say nothing of a worker that was refused afterward", async () => {
      container.refused = new Error("The operation is insecure.");
      watchWorker()();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.NONE);
    });

    it("should say nothing of what becomes of the worker afterward", async () => {
      stop = watchWorker();
      await settle();
      container.registration.begin();
      stop();
      container.registration.fail();
      container.serve();
      await settle();

      expect(useAppStore.getState().offline).toBe(EOfflineStatus.NONE);
      expect(recording.toasts).toEqual([]);
    });
  });
});
