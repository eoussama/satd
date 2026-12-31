import { describe, expect, it, vi } from "vitest";

import { EHalf } from "../core/enums/half.enum.ts";
import { useHalvesStore } from "./halves.state.ts";



describe("the halves store", () => {
  it("should know nothing of how tall the side panel is until it is measured, and have the layers give way", () => {
    expect(useHalvesStore.getState()).toMatchObject({ height: 0, yielding: EHalf.LAYERS });
  });

  it("should take note of how tall the panel is, and of the half that gives way", () => {
    useHalvesStore.getState().measure(640);
    useHalvesStore.getState().give(EHalf.PROPERTIES);

    expect(useHalvesStore.getState()).toMatchObject({ height: 640, yielding: EHalf.PROPERTIES });
  });

  it("should take note of how far down each thing is scrolled as it is taken away", () => {
    useHalvesStore.getState().leave("fields", 40);
    useHalvesStore.getState().leave("rows", 60);
    useHalvesStore.getState().leave("fields", 0);

    expect(useHalvesStore.getState().tops).toEqual(new Map([["fields", 0], ["rows", 60]]));
  });

  it("should tell its listeners nothing when nothing changes", () => {
    const listener = vi.fn();
    const unsubscribe = useHalvesStore.subscribe(listener);

    useHalvesStore.getState().measure(0);
    useHalvesStore.getState().give(EHalf.LAYERS);
    useHalvesStore.getState().leave("fields", 0);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
