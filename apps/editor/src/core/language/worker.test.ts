import { tryCatch } from "@eoussama/core";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";



describe("what runs in a worker", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.resetModules();
  });

  it.each([
    ["the one that reads the game", async () => import("../game/game.worker.ts")],
    ["the one that paints a picture", async () => import("../shot/shot.worker.ts")],
  ])("should say nothing as it is loaded, since it is told the language only then: %s", async (_, load) => {
    const { getSpoken } = await import("@satd/language");

    expect(() => getSpoken()).toThrow("No language is spoken yet");
    expect((await tryCatch(load))[0]).toBeNull();
  });
});
