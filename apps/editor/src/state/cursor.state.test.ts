import { describe, expect, it, vi } from "vitest";

import { useCursorStore } from "./cursor.state.ts";



describe("the cursor store", () => {
  it("should start with the pointer nowhere over the stage", () => {
    expect(useCursorStore.getState().position).toBeNull();
  });

  it("should take where the pointer is, and that it has left", () => {
    useCursorStore.getState().move({ x: 120, y: 48 });

    expect(useCursorStore.getState().position).toEqual({ x: 120, y: 48 });

    useCursorStore.getState().move(null);

    expect(useCursorStore.getState().position).toBeNull();
  });

  it("should tell its listeners of a move, and of nothing when the pointer is where it was", () => {
    const listener = vi.fn();
    const unsubscribe = useCursorStore.subscribe(listener);

    useCursorStore.getState().move(null);
    useCursorStore.getState().move({ x: 120, y: 48 });
    useCursorStore.getState().move({ x: 120, y: 48 });
    useCursorStore.getState().move({ x: 120, y: 49 });
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
