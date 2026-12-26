import { describe, expect, it, vi } from "vitest";

import { ELayersTab } from "../core/enums/layers-tab.enum.ts";
import { useLayersStore } from "./layers.state.ts";



describe("the layers store", () => {
  it("should start on the list of layers, with nothing being renamed and no row to count from", () => {
    const { tab, renaming, anchor, active } = useLayersStore.getState();

    expect(tab).toBe(ELayersTab.LAYERS);
    expect(renaming).toBeNull();
    expect(anchor).toBeNull();
    expect(active).toBeNull();
  });

  it("should show the tab it is told to", () => {
    useLayersStore.getState().showTab(ELayersTab.ISSUES);

    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });

  it("should take the TextDraw to rename, and that the renaming is over", () => {
    useLayersStore.getState().rename("a");

    expect(useLayersStore.getState().renaming).toBe("a");

    useLayersStore.getState().rename(null);

    expect(useLayersStore.getState().renaming).toBeNull();
  });

  it("should show the list of layers to rename in, and stay on it when the renaming is over", () => {
    useLayersStore.getState().showTab(ELayersTab.ISSUES);
    useLayersStore.getState().rename("a");

    expect(useLayersStore.getState().tab).toBe(ELayersTab.LAYERS);

    useLayersStore.getState().showTab(ELayersTab.ISSUES);
    useLayersStore.getState().rename(null);

    expect(useLayersStore.getState().tab).toBe(ELayersTab.ISSUES);
  });

  it("should take the rows the keyboard and Shift count from", () => {
    useLayersStore.getState().track("a", "c");

    expect(useLayersStore.getState().anchor).toBe("a");
    expect(useLayersStore.getState().active).toBe("c");
    expect(useLayersStore.getState().roamed).toBeNull();
  });

  it("should take what was selected when the keyboard goes to a row without picking it", () => {
    const selection = ["a"];

    useLayersStore.getState().track("a", "c", selection);

    expect(useLayersStore.getState().roamed).toBe(selection);

    useLayersStore.getState().track("c", "c");

    expect(useLayersStore.getState().roamed).toBeNull();
  });

  it("should tell no listener when nothing changes", () => {
    useLayersStore.getState().showTab(ELayersTab.ISSUES);
    useLayersStore.getState().track("a", "c");

    const listener = vi.fn();
    const unsubscribe = useLayersStore.subscribe(listener);

    useLayersStore.getState().showTab(ELayersTab.ISSUES);
    useLayersStore.getState().rename(null);
    useLayersStore.getState().track("a", "c");
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
