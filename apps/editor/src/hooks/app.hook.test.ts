import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EOfflineStatus } from "../core/enums/offline-status.enum.ts";
import { useAppStore } from "../state/app.state.ts";
import { FakeContainer } from "../test/workers.ts";
import { useApp } from "./app.hook.ts";



let container: FakeContainer;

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

  it("should take the browser's offer to install the editor, until the editor is gone", () => {
    const { unmount } = renderHook(() => useApp());

    act(() => void window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn() })));

    expect(useAppStore.getState().installable).toBe(true);

    unmount();

    expect(useAppStore.getState().installable).toBe(false);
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
