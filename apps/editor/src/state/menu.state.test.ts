import { beforeEach, describe, expect, it, vi } from "vitest";

import { MENU_RECENT_KEPT, MENU_STORAGE_KEY } from "../core/consts/menu.const.ts";
import { useMenuStore } from "./menu.state.ts";



describe("the store of the command menu", () => {
  beforeEach(async () => {
    vi.resetModules();
    await import("@satd/language/english");
  });

  it("should start with nothing used and no texture known", () => {
    expect(useMenuStore.getState()).toMatchObject({ used: [], sprites: [] });
  });

  it("should keep what was used, the latest first and each once", () => {
    ["a", "b", "a"].forEach(useMenuStore.getState().use);

    expect(useMenuStore.getState().used).toEqual(["a", "b"]);
    expect(JSON.parse(localStorage.getItem(MENU_STORAGE_KEY) ?? "")).toEqual({ used: ["a", "b"] });
  });

  it("should let go of what was used longest ago", () => {
    Array.from({ length: MENU_RECENT_KEPT + 3 }, (_, index) => String(index)).forEach(useMenuStore.getState().use);

    expect(useMenuStore.getState().used).toHaveLength(MENU_RECENT_KEPT);
    expect(useMenuStore.getState().used[0]).toBe(String(MENU_RECENT_KEPT + 2));
  });

  it("should start from what the browser kept, and take nothing of what is no list of ids", async () => {
    localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify({ used: ["a", 5, "b"] }));

    const kept = await import("./menu.state.ts");

    expect(kept.useMenuStore.getState().used).toEqual(["a", "b"]);

    vi.resetModules();
    await import("@satd/language/english");
    localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify("a"));

    const broken = await import("./menu.state.ts");

    expect(broken.useMenuStore.getState().used).toEqual([]);
  });

  it("should take the textures that are known", () => {
    useMenuStore.getState().know(["hud:arrow"]);

    expect(useMenuStore.getState().sprites).toEqual(["hud:arrow"]);
  });
});
