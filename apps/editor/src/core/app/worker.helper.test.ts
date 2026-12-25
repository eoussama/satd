import type { IToastRecording } from "../../test/toasts.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { recordToasts } from "../../test/toasts.ts";
import { FakeContainer } from "../../test/workers.ts";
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
