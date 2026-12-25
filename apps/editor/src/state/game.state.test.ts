import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { describe, expect, it, vi } from "vitest";

import { TEST_FONT_DATA } from "../test/fonts.ts";
import { useGameStore } from "./game.state.ts";



describe("the game store", () => {
  it("should start with the widths that stand in for the game's", () => {
    expect(useGameStore.getState().data).toBe(APPROXIMATE_FONT_DATA);
  });

  it("should take the widths text is laid out with", () => {
    useGameStore.getState().setData(TEST_FONT_DATA);

    expect(useGameStore.getState().data).toBe(TEST_FONT_DATA);
  });

  it("should tell its listeners of other widths, and of nothing while they stay the same", () => {
    const listener = vi.fn();
    const unsubscribe = useGameStore.subscribe(listener);

    useGameStore.getState().setData(APPROXIMATE_FONT_DATA);
    useGameStore.getState().setData(TEST_FONT_DATA);
    useGameStore.getState().setData(TEST_FONT_DATA);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
