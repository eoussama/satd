import { describe, expect, it, vi } from "vitest";

import { useHoverStore } from "./hover.state.ts";



describe("the hover store", () => {
  it("should start with the pointer over no TextDraw", () => {
    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should take the TextDraw the pointer is over, and that it is over none", () => {
    useHoverStore.getState().hover("a");

    expect(useHoverStore.getState().id).toBe("a");

    useHoverStore.getState().hover(null);

    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should tell its listeners of another TextDraw, and of nothing while the pointer stays over the same", () => {
    const listener = vi.fn();
    const unsubscribe = useHoverStore.subscribe(listener);

    useHoverStore.getState().hover(null);
    useHoverStore.getState().hover("a");
    useHoverStore.getState().hover("a");
    useHoverStore.getState().hover("b");
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
