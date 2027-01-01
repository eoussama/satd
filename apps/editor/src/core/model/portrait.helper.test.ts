import type { IPreviewCommand } from "@satd/layout";

import type { IGameService, IThumbnail } from "../types/game.type.ts";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { useGameStore } from "../../state/game.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { PORTRAIT_SIZE } from "../consts/portrait.const.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { forgetPortrait, toPortraitCommand, watchPortrait } from "./portrait.helper.ts";



vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

const PORTRAIT: IThumbnail = { width: 1, height: 1, pixels: new Uint8ClampedArray(4) };
const asked: Array<number> = [];

let read = 0;

/**
 * @description
 * Wait for everything that is ready to happen
 *
 * @returns A promise that settles once it has
 */
async function settle(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 0));
}

describe("the small pictures of models", () => {
  beforeEach(() => {
    asked.length = 0;
    TEST_SERVICE.current = {
      portrait: async (command: IPreviewCommand, size: number) => {
        asked.push(command.preview.model);
        expect(size).toBe(PORTRAIT_SIZE);

        return command.preview.model === 0 ? null : PORTRAIT;
      },
    } as unknown as IGameService;
    // Each test has a game of its own.
    useGameStore.getState().take({ ...TEST_REPORT, readAt: ++read });
  });

  it("should be made one after the other, in the order they came to be shown, and shown as they are made", async () => {
    const show = vi.fn();

    watchPortrait(411, show);
    watchPortrait(400, show);
    watchPortrait(0, show);
    expect(asked).toEqual([411]);
    await settle();

    expect(asked).toEqual([411, 400, 0]);
    expect(show.mock.calls).toEqual([[PORTRAIT], [PORTRAIT], [null]]);
  });

  it("should not be made of what is no longer shown by the time its turn comes", async () => {
    const show = vi.fn();

    watchPortrait(411, show);

    const stop = watchPortrait(400, show);

    watchPortrait(401, show);
    stop();
    await settle();

    expect(asked).toEqual([411, 401]);
  });

  it("should be made once, for everyone who shows the model", async () => {
    const [first, second, third] = [vi.fn(), vi.fn(), vi.fn()];

    watchPortrait(411, first);
    watchPortrait(411, second);
    await settle();
    watchPortrait(411, third);

    expect(asked).toEqual([411]);
    expect([first, second, third].map(show => show.mock.calls.length)).toEqual([1, 1, 1]);
  });

  it("should be made anew once more of the game is within reach, and when a model is no longer what it was", async () => {
    watchPortrait(411, () => {});
    await settle();
    useGameStore.getState().take({ ...TEST_REPORT, readAt: read, archives: EArchiveReach.AT_HAND });
    watchPortrait(411, () => {});
    await settle();
    expect(asked).toEqual([411, 411]);

    forgetPortrait(411);
    watchPortrait(411, () => {});
    await settle();
    expect(asked).toEqual([411, 411, 411]);
  });

  it("should show a skin from the front, a weapon from its side and further away, and anything else from three quarters, on nothing", () => {
    expect(toPortraitCommand(7).preview).toMatchObject({ rotation: { x: 0, y: 0, z: 0 }, zoom: 1 });
    expect(toPortraitCommand(355).preview).toMatchObject({ rotation: { x: 0, y: -45, z: 0 }, zoom: 2 });
    expect(toPortraitCommand(411).preview).toMatchObject({ rotation: { x: -15, y: 0, z: -35 }, vehicleColors: [-1, -1] });
    expect(toPortraitCommand(1500).backgroundColor).toBe(0);
  });
});
