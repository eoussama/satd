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

  it("should have what the status bar says of it", () => {
    useTypingStore.getState().tell({ first: "Type the text.", more: "" });
    expect(useTypingStore.getState().hint).toEqual({ first: "Type the text.", more: "" });

    useTypingStore.getState().tell(null);
    expect(useTypingStore.getState().hint).toBeNull();
  });

  it("should tell nobody of what it has already", () => {
    useTypingStore.getState().tell({ first: "Type the text.", more: "" });

    const listener = vi.fn();
    const unsubscribe = useTypingStore.subscribe(listener);

    useTypingStore.getState().show(null);
    useTypingStore.getState().tell({ first: "Type the text.", more: "" });
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
