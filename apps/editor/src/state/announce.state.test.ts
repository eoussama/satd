import { describe, expect, it, vi } from "vitest";

import { useAnnounceStore } from "./announce.state.ts";



describe("the announce store", () => {
  it("should start with nothing said", () => {
    expect(useAnnounceStore.getState().message).toBe("");
  });

  it("should take what is said, and tell the same words said twice from words said once", () => {
    useAnnounceStore.getState().say("Moved to 10, 20");
    useAnnounceStore.getState().say("Moved to 10, 20");

    expect(useAnnounceStore.getState()).toMatchObject({ message: "Moved to 10, 20", count: 2 });
  });

  it("should say nothing of an empty message", () => {
    const listener = vi.fn();
    const unsubscribe = useAnnounceStore.subscribe(listener);

    useAnnounceStore.getState().say("");
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
