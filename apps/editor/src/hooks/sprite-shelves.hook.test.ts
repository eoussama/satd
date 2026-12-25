import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useCustomStore } from "../state/custom.state.ts";
import { useGameStore } from "../state/game.state.ts";
import { createCustom } from "../test/custom.ts";
import { TEST_REPORT } from "../test/report.ts";
import { useSpriteShelves } from "./sprite-shelves.hook.ts";



describe("useSpriteShelves", () => {
  beforeEach(() => {
    useGameStore.getState().take(null);
    useCustomStore.getState().open([]);
  });

  it("should offer nothing while nothing is known of the game and the project has no model", () => {
    expect(renderHook(useSpriteShelves).result.current).toEqual([]);
  });

  it("should follow the libraries of the game and the custom models of the project", () => {
    const { result } = renderHook(useSpriteShelves);

    act(() => useCustomStore.getState().open([createCustom(-2000)]));
    expect(result.current.map(shelf => shelf.id)).toEqual(["mdl-2000"]);

    act(() => useGameStore.getState().take({ ...TEST_REPORT, libraries: [{ name: "hud", path: "models/hud.txd", size: 10 }] }));
    expect(result.current.map(shelf => shelf.id)).toEqual(["mdl-2000", "weapon-icons", "hud"]);
  });

  it("should stay the same list while neither changes", () => {
    useGameStore.getState().take(TEST_REPORT);

    const { result } = renderHook(useSpriteShelves);
    const before = result.current;

    act(() => useGameStore.getState().bump());
    expect(result.current).toBe(before);
  });
});
