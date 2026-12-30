import { createDocument } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadAhead } from "../core/app/part.helper.ts";
import { PARTS } from "../core/consts/part.const.ts";
import { EOfflineStatus } from "../core/enums/offline-status.enum.ts";
import { keepProject } from "../core/project/autosave.helper.ts";
import { createProject, serializeProject } from "../core/project/project.helper.ts";
import { closeDatabase } from "../core/storage/database.helper.ts";
import { useAppStore } from "../state/app.state.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { createFakeIndexedDb } from "../test/indexeddb.ts";
import { FakeContainer } from "../test/workers.ts";
import { useApp } from "./app.hook.ts";



let container: FakeContainer;

// Loading every part takes longer than a test waits for anything.
vi.mock("../core/app/part.helper.ts", async original => ({ ...await original<typeof import("../core/app/part.helper.ts")>(), loadAhead: vi.fn(async () => {}) }));

describe("useApp", () => {
  beforeEach(() => {
    container = new FakeContainer();
    vi.stubEnv("PROD", true);
    vi.stubGlobal("navigator", { serviceWorker: container });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("should register the service worker of the editor, and tell the app store once the browser keeps the editor", async () => {
    container.serve();

    const { unmount } = renderHook(() => useApp());

    await vi.waitFor(() => expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY));

    expect(container.registered).toEqual(["./sw.js"]);

    unmount();
  });

  it("should load the parts that show only once they are opened first, and have the browser keep the editor after that", async () => {
    let finish: () => void = () => {};

    vi.mocked(loadAhead).mockReturnValueOnce(new Promise(resolve => void (finish = resolve)));

    const { unmount } = renderHook(() => useApp());

    await act(async () => {});

    expect(loadAhead).toHaveBeenLastCalledWith(PARTS);
    expect(container.registered).toEqual([]);

    await act(async () => finish());

    expect(container.registered).toEqual(["./sw.js"]);

    unmount();
  });

  it("should open the editor anew when the back button brings it back, for as long as it shows", () => {
    const reload = vi.spyOn(window.location, "reload").mockImplementation(() => {});
    const { unmount } = renderHook(() => useApp());

    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    unmount();
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));

    expect(reload).toHaveBeenCalledOnce();

    reload.mockRestore();
  });

  it("should have the browser keep nothing once the editor is gone before the parts were loaded", async () => {
    const { unmount } = renderHook(() => useApp());

    unmount();
    await act(async () => {});

    expect(container.registered).toEqual([]);
  });

  it("should open the project file the editor is launched with", async () => {
    const text = serializeProject(createProject(createDocument({ name: "Speedometer" })));
    const handle = { kind: "file", name: "speedometer.satd.json", getFile: async () => new File([text], "speedometer.satd.json") };

    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    vi.stubGlobal("launchQueue", { setConsumer: (consumer: (launch: ILaunchParams) => void) => consumer({ files: [handle as unknown as FileSystemHandle] }) });

    const { unmount } = renderHook(() => useApp());

    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer"));
    await act(async () => keepProject());
    closeDatabase();
    unmount();
  });

  it("should ask the browser to keep what the editor stores for good as the user goes on with a project of an earlier visit", async () => {
    const persist = vi.fn(async () => true);

    vi.stubGlobal("navigator", { serviceWorker: container, storage: { persisted: async () => false, persist } });

    useProjectStore.getState().list([{ id: "one", name: "Speedometer", count: 1, updatedAt: 500 }]);

    const { unmount } = renderHook(() => useApp());

    act(() => useProjectStore.getState().keep({ id: "one", name: "Speedometer", count: 2, updatedAt: 1000 }, null));

    await vi.waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
    unmount();
  });

  it("should stop following the worker once the editor is gone", async () => {
    container.serve();

    const { unmount } = renderHook(() => useApp());

    await vi.waitFor(() => expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY));
    unmount();
    container.registration.begin();
    container.registration.finish();

    expect(useAppStore.getState().update).toBe(false);
  });
});
