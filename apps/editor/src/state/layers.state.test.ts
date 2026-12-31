import type { ILayerListPlace } from "../core/types/layer.type.ts";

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

  it("should keep what is searched for in the list of each project apart, and nothing of one whose search is over", () => {
    useLayersStore.getState().search("one", "buy");
    useLayersStore.getState().search("two", "box");

    expect([...useLayersStore.getState().searches]).toEqual([["one", "buy"], ["two", "box"]]);

    useLayersStore.getState().search("one", "");

    expect([...useLayersStore.getState().searches]).toEqual([["two", "box"]]);

    const { searches } = useLayersStore.getState();

    useLayersStore.getState().search("two", "box");

    expect(useLayersStore.getState().searches).toBe(searches);
  });

  it("should show the list to be searched in, until the field has the keys", () => {
    useLayersStore.getState().showTab(ELayersTab.ISSUES);
    useLayersStore.getState().seek();

    expect(useLayersStore.getState().tab).toBe(ELayersTab.LAYERS);
    expect(useLayersStore.getState().sought).toBe(true);

    useLayersStore.getState().answer();

    expect(useLayersStore.getState().sought).toBe(false);
  });

  it("should take note of where the list of each project is left", () => {
    const first: ILayerListPlace = { top: 60, row: "b", selection: ["b"] };
    const second: ILayerListPlace = { top: 0, row: null, selection: [] };

    useLayersStore.getState().leave("one", { top: 40, row: "a", selection: ["a"] });
    useLayersStore.getState().leave("two", second);
    useLayersStore.getState().leave("one", first);

    expect(useLayersStore.getState().places).toEqual(new Map([["one", first], ["two", second]]));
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
