import { describe, expect, it, vi } from "vitest";

import { typed } from "../test/typing.ts";
import { useTypingStore } from "./typing.state.ts";



describe("the typing store", () => {
  it("should start with nothing typed", () => {
    expect(useTypingStore.getState().typed).toBeNull();
  });

  it("should have what is typed, and nothing once that is over", () => {
    const text = typed("Hello");

    useTypingStore.getState().show(text);
    expect(useTypingStore.getState().typed).toBe(text);

    useTypingStore.getState().show(null);
    expect(useTypingStore.getState().typed).toBeNull();
  });

  it("should tell nobody of what it has already", () => {
    const listener = vi.fn();
    const unsubscribe = useTypingStore.subscribe(listener);

    useTypingStore.getState().show(null);
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
