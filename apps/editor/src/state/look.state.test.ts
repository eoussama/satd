import { describe, expect, it, vi } from "vitest";

import { ELook } from "../core/enums/look.enum.ts";
import { useLookStore } from "./look.state.ts";



describe("the look store", () => {
  it("should start with the look of a page that says nothing of one", () => {
    expect(useLookStore.getState().look).toBe(ELook.DARK);
  });

  it("should start with the light look on a page that has it", async () => {
    document.documentElement.dataset.look = "light";
    vi.resetModules();
    await import("@satd/language/english");

    const { useLookStore: store } = await import("./look.state.ts");

    document.documentElement.removeAttribute("data-look");

    expect(store.getState().look).toBe(ELook.LIGHT);
  });

  it("should take a look, and tell of it once", () => {
    const listener = vi.fn();
    const unsubscribe = useLookStore.subscribe(listener);

    useLookStore.getState().take(ELook.LIGHT);
    useLookStore.getState().take(ELook.LIGHT);
    unsubscribe();

    expect(useLookStore.getState().look).toBe(ELook.LIGHT);
    expect(listener).toHaveBeenCalledOnce();
  });
});
