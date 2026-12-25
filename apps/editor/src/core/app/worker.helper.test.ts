import type { IToastRecording } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { FakeContainer } from "../../test/workers.ts";
import { UPDATE_LOOK_INTERVAL } from "../consts/worker.const.ts";
import { EOfflineStatus } from "../enums/offline-status.enum.ts";
import { watchWorker } from "./worker.helper.ts";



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
