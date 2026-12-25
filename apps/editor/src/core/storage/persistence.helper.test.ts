import type { IProjectSummary } from "../types/storage.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useProjectStore } from "../../state/project.state.ts";
import { watchPersistence } from "./persistence.helper.ts";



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
    persist = vi.fn(async () => true);
    vi.stubGlobal("navigator", { storage: { persisted, persist } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should ask nothing of the browser while it keeps no project", async () => {
    const stop = watchPersistence();

    useProjectStore.getState().report(useProjectStore.getState().status, null);
    useProjectStore.getState().open("two");
    await settle();

    expect(persisted).not.toHaveBeenCalled();
    expect(persist).not.toHaveBeenCalled();

    stop();
  });

  it("should ask the browser as it comes to keep its first project, once", async () => {
    const stop = watchPersistence();

    useProjectStore.getState().keep(SUMMARY, null);
    useProjectStore.getState().keep({ ...SUMMARY, updatedAt: 2000 }, null);
    useProjectStore.getState().keep({ ...SUMMARY, id: "two" }, null);
    await settle();

    expect(persist).toHaveBeenCalledTimes(1);

    stop();
  });

  it("should ask the browser as the editor opens when it keeps a project already", async () => {
    useProjectStore.getState().list([SUMMARY]);

    const stop = watchPersistence();

    await settle();

    expect(persist).toHaveBeenCalledTimes(1);

    stop();
  });

  it("should ask nothing of a browser that keeps the editor's storage for good already", async () => {
    persisted.mockResolvedValue(true);
    useProjectStore.getState().list([SUMMARY]);

    const stop = watchPersistence();

    await settle();

    expect(persisted).toHaveBeenCalledTimes(1);
    expect(persist).not.toHaveBeenCalled();

    stop();
  });

  it("should change nothing in a browser that cannot be asked, or that fails to answer", async () => {
    vi.stubGlobal("navigator", {});
    useProjectStore.getState().list([SUMMARY]);

    expect(() => watchPersistence()()).not.toThrow();

    persisted.mockRejectedValue(new Error("The operation is insecure."));
    vi.stubGlobal("navigator", { storage: { persisted, persist } });
    watchPersistence()();
    await settle();

    expect(persist).not.toHaveBeenCalled();
  });

  it("should ask nothing once it is no longer watched", async () => {
    watchPersistence()();
    useProjectStore.getState().keep(SUMMARY, null);
    await settle();

    expect(persist).not.toHaveBeenCalled();
  });
});
