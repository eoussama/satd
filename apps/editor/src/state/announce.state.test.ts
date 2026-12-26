import { describe, expect, it, vi } from "vitest";

import { ANNOUNCEMENTS_KEPT } from "../core/consts/announce.const.ts";
import { useAnnounceStore } from "./announce.state.ts";



describe("the announce store", () => {
  it("should start with nothing said", () => {
    expect(useAnnounceStore.getState().said).toEqual([]);
  });

  it("should take what is said, and tell the same words said twice from words said once", () => {
    useAnnounceStore.getState().say("Moved to 10, 20");
    useAnnounceStore.getState().say("Moved to 10, 20");

    const { said } = useAnnounceStore.getState();

    expect(said.map(({ message }) => message)).toEqual(["Moved to 10, 20", "Moved to 10, 20"]);
    expect(said[0]?.id).not.toBe(said[1]?.id);
  });

  it("should keep the last few things alone", () => {
    for (let count = 1; count <= ANNOUNCEMENTS_KEPT + 2; count++) {
      useAnnounceStore.getState().say(`Zoom ${count}%`);
    }

    expect(useAnnounceStore.getState().said).toHaveLength(ANNOUNCEMENTS_KEPT);
    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe(`Zoom ${ANNOUNCEMENTS_KEPT + 2}%`);
  });

  it("should hold what was done until it is told, which is once", () => {
    const { finish, takeDone } = useAnnounceStore.getState();

    expect(takeDone()).toBeNull();

    finish("Grid: On");
    finish("Grid: Off");

    expect(takeDone()).toBe("Grid: Off");
    expect(takeDone()).toBeNull();
    expect(useAnnounceStore.getState().said).toEqual([]);
  });

  it("should say nothing of an empty message", () => {
    const listener = vi.fn();
    const unsubscribe = useAnnounceStore.subscribe(listener);

    useAnnounceStore.getState().say("");
    unsubscribe();

    expect(listener).not.toHaveBeenCalled();
  });
});
