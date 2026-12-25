import type { IProjectSummary } from "../types/storage.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAppStore } from "../../state/app.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { PERSISTENCE_PAUSE, PERSISTENCE_STORAGE_KEY } from "../consts/storage.const.ts";
import { EPersistence } from "../enums/persistence.enum.ts";
import { askPersistence, readPersistence, watchPersistence } from "./persistence.helper.ts";



const SUMMARY: IProjectSummary = { id: "one", name: "Speedometer", count: 2, updatedAt: 1000 };

let persisted: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
let persist: ReturnType<typeof vi.fn<() => Promise<boolean>>>;

/**
 * @description
 * Wait for what the browser answers later to have been answered
 *
 * @returns A promise that settles once every answer that was due has come
 */
async function settle(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve));
}

describe("keeping what the editor stores for good", () => {
  beforeEach(() => {
    persisted = vi.fn(async () => false);
    persist = vi.fn(async () => {
      persisted.mockResolvedValue(true);

      return true;
    });
    vi.stubGlobal("navigator", { storage: { persisted, persist } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should say how long the browser keeps it, without asking anything", async () => {
    expect(await readPersistence()).toBe(EPersistence.LOOSE);

    persisted.mockResolvedValue(true);

    expect(await readPersistence()).toBe(EPersistence.KEPT);
    expect(useAppStore.getState().persistence).toBe(EPersistence.KEPT);

    vi.stubGlobal("navigator", {});

    expect(await readPersistence()).toBe(EPersistence.UNKNOWN);
    expect(persist).not.toHaveBeenCalled();
  });

  it("should tell whether the browser agreed", async () => {
    expect(await askPersistence()).toBe(true);

    persisted.mockResolvedValue(false);
    persist.mockResolvedValue(false);

    expect(await askPersistence()).toBe(false);
    expect(useAppStore.getState().persistence).toBe(EPersistence.LOOSE);
  });

  it("should not be asked on a first visit, as the first project is kept", async () => {
    const stop = watchPersistence();

    useProjectStore.getState().keep(SUMMARY, null);
    await settle();

    expect(persist).not.toHaveBeenCalled();

    stop();
  });

  it("should be asked once, as the user goes on with the work of an earlier visit", async () => {
    useProjectStore.getState().list([SUMMARY]);

    const stop = watchPersistence();

    await settle();
    expect(persist).not.toHaveBeenCalled();

    useProjectStore.getState().keep({ ...SUMMARY, updatedAt: 2000 }, null);
    useProjectStore.getState().keep({ ...SUMMARY, id: "two" }, null);
    await settle();

    expect(persist).toHaveBeenCalledTimes(1);

    stop();
  });

  it("should be asked on a first visit too once the user gave the editor their game files", async () => {
    const stop = watchPersistence();

    useGameStore.setState({ game: {} as never });
    useProjectStore.getState().keep(SUMMARY, null);
    await settle();

    expect(persist).toHaveBeenCalledTimes(1);

    stop();
  });

  it("should not be asked for some days after the browser did not agree, unless the editor is installed", async () => {
    localStorage.setItem(PERSISTENCE_STORAGE_KEY, String(Date.now() - PERSISTENCE_PAUSE + 60_000));
    useProjectStore.getState().list([SUMMARY]);

    const stop = watchPersistence();

    useProjectStore.getState().keep({ ...SUMMARY, updatedAt: 2000 }, null);
    await settle();
    expect(persist).not.toHaveBeenCalled();

    window.dispatchEvent(new Event("appinstalled"));
    await settle();
    expect(persist).toHaveBeenCalledTimes(1);

    stop();
  });

  it("should not be asked of a browser that keeps the storage already", async () => {
    persisted.mockResolvedValue(true);
    useProjectStore.getState().list([SUMMARY]);

    const stop = watchPersistence();

    useProjectStore.getState().keep({ ...SUMMARY, updatedAt: 2000 }, null);
    await settle();

    expect(persist).not.toHaveBeenCalled();

    stop();
  });

  it("should change nothing in a browser that cannot be asked", async () => {
    vi.stubGlobal("navigator", {});
    useProjectStore.getState().list([SUMMARY]);

    const stop = watchPersistence();

    useProjectStore.getState().keep({ ...SUMMARY, updatedAt: 2000 }, null);
    await settle();

    expect(useAppStore.getState().persistence).toBe(EPersistence.UNKNOWN);

    stop();
  });

  it("should not be asked once it is no longer watched", async () => {
    useProjectStore.getState().list([SUMMARY]);
    watchPersistence()();
    useProjectStore.getState().keep({ ...SUMMARY, updatedAt: 2000 }, null);
    await settle();

    expect(persist).not.toHaveBeenCalled();
  });
});
