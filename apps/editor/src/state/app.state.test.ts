import { describe, expect, it, vi } from "vitest";

import { EOfflineStatus } from "../core/enums/offline-status.enum.ts";
import { useAppStore } from "./app.state.ts";



describe("the app store", () => {
  it("should start with nothing known of whether the browser keeps the editor, no new version and nothing offered", () => {
    expect(useAppStore.getState()).toMatchObject({ offline: EOfflineStatus.NONE, update: false, installable: false });
  });

  it("should take whether the browser keeps the editor", () => {
    useAppStore.getState().report(EOfflineStatus.READY);

    expect(useAppStore.getState().offline).toBe(EOfflineStatus.READY);

    useAppStore.getState().report(EOfflineStatus.FAILED);

    expect(useAppStore.getState().offline).toBe(EOfflineStatus.FAILED);
  });

  it("should take note that a new version waits", () => {
    useAppStore.getState().announce();

    expect(useAppStore.getState().update).toBe(true);
  });

  it("should take whether the browser offers to install the editor, and that it no longer does", () => {
    useAppStore.getState().offer(true);

    expect(useAppStore.getState().installable).toBe(true);

    useAppStore.getState().offer(false);

    expect(useAppStore.getState().installable).toBe(false);
  });

  it("should tell its listeners of what changed, and of nothing that was known already", () => {
    const listener = vi.fn();
    const unsubscribe = useAppStore.subscribe(listener);

    useAppStore.getState().report(EOfflineStatus.NONE);
    useAppStore.getState().offer(false);
    useAppStore.getState().report(EOfflineStatus.READY);
    useAppStore.getState().report(EOfflineStatus.READY);
    useAppStore.getState().announce();
    useAppStore.getState().announce();
    useAppStore.getState().offer(true);
    useAppStore.getState().offer(true);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(3);
  });
});
