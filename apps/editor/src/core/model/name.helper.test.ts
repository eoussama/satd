import type { IGameService } from "../types/game.type.ts";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { createCustom } from "../../test/custom.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { forgetModelNames, getModelName, requestModelNames } from "./name.helper.ts";



vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

const names = vi.fn<IGameService["names"]>(async () => ({ ids: Int32Array.from([411, 1500]), names: "infernus\ntest_crate" }));

let read = 0;

describe("what a model is called", () => {
  beforeEach(() => {
    names.mockClear();
    TEST_SERVICE.current = { names } as unknown as IGameService;
    // Each test has a game of its own.
    useGameStore.getState().take({ ...TEST_REPORT, readAt: ++read });
  });

  it("should be what people call it, under the number as the client reads it", () => {
    expect(getModelName(411)).toBe("Infernus");
    expect(getModelName(65536 + 411)).toBe("Infernus");
    expect(getModelName(1500)).toBeNull();
  });

  it("should be what its file is called for a custom model of the project", () => {
    useCustomStore.getState().open([createCustom(-2000)]);

    expect(getModelName(-2000)).toBe("model-2000");
    expect(getModelName(-2001)).toBeNull();
  });

  it("should be what the game calls it when people have no name for it, once the game was asked, and say so to what draws", async () => {
    const { revision } = useGameStore.getState();

    requestModelNames();
    await vi.waitFor(() => expect(getModelName(1500)).toBe("test_crate"));

    expect(getModelName(411)).toBe("Infernus");
    expect(useGameStore.getState().revision).toBe(revision + 1);
  });

  it("should be asked of the game once, and again when the game was read again", async () => {
    requestModelNames();
    requestModelNames();
    useGameStore.getState().take({ ...TEST_REPORT, readAt: read });
    requestModelNames();
    expect(names).toHaveBeenCalledOnce();

    useGameStore.getState().take({ ...TEST_REPORT, readAt: ++read });
    requestModelNames();
    expect(names).toHaveBeenCalledTimes(2);
  });

  it("should not be asked for while nothing is known of the game, and again after a failure", async () => {
    useGameStore.getState().take(null);
    requestModelNames();
    expect(names).not.toHaveBeenCalled();

    useGameStore.getState().take({ ...TEST_REPORT, readAt: read });
    names.mockRejectedValueOnce(new Error("The worker stopped."));
    requestModelNames();
    await new Promise(settled => setTimeout(settled, 0));
    requestModelNames();
    expect(names).toHaveBeenCalledTimes(2);
  });

  it("should be forgotten with the game it was read from, with what is still being asked of that game", async () => {
    requestModelNames();
    await vi.waitFor(() => expect(getModelName(1500)).toBe("test_crate"));
    forgetModelNames();
    expect(getModelName(1500)).toBeNull();
    expect(getModelName(411)).toBe("Infernus");

    requestModelNames();
    forgetModelNames();
    await new Promise(settled => setTimeout(settled, 0));
    expect(getModelName(1500)).toBeNull();
  });
});
