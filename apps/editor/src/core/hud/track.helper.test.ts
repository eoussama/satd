import type { IGameService, ITextureBundle } from "../types/game.type.ts";
import type { IHudImage } from "../types/hud.type.ts";

import { EHudPart } from "@satd/hud";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGameStore } from "../../state/game.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { TEST_SERVICE } from "../../test/service.ts";
import { HUD_PART } from "../consts/part.const.ts";
import { showAllHud, showHudPart } from "./parts.helper.ts";
import { trackHud } from "./track.helper.ts";



vi.mock("../game/client.helper.ts", async () => ({ getGameClient: (await import("../../test/service.ts")).getTestService }));

/**
 * @description
 * List the pictures the stage is given
 *
 * @returns The pictures
 */
function listImages(): ReadonlyArray<IHudImage> {
  return useHudStore.getState().images;
}

describe("keeping the pictures of the HUD", () => {
  let stop: () => void;

  beforeEach(() => {
    stop = trackHud();
  });

  afterEach(() => {
    stop();
    useHudStore.getState().show([]);
  });

  it("should load nothing while nothing shows", () => {
    const load = vi.spyOn(HUD_PART, "load");

    useViewStore.getState().setScreen({ width: 1280, height: 720 });

    expect(load).not.toHaveBeenCalled();
    expect(listImages()).toEqual([]);
    load.mockRestore();
  });

  it("should have those of the parts that show, and none once they are hidden", async () => {
    showHudPart(EHudPart.HEALTH, true);

    await vi.waitFor(() => expect(listImages().map(image => image.part)).toEqual([EHudPart.HEALTH]), 15_000);

    const [health] = listImages();

    showHudPart(EHudPart.CHAT, true);

    await vi.waitFor(() => expect(listImages().map(image => image.part)).toEqual([EHudPart.HEALTH, EHudPart.CHAT]));
    expect(listImages()[0]).toBe(health);

    showAllHud(false);

    expect(listImages()).toEqual([]);
  });

  it("should go with the target screen and with how the chat shows", async () => {
    showHudPart(EHudPart.CHAT, true);
    await vi.waitFor(() => expect(listImages()).toHaveLength(1), 15_000);

    const { height } = listImages()[0]?.rect ?? { height: 0 };

    useSettingsStore.getState().setHud({ chatLines: 20 });
    await vi.waitFor(() => expect(listImages()[0]?.rect.height).toBeGreaterThan(height + 150));

    useViewStore.getState().setScreen({ width: 800, height: 600 });
    await vi.waitFor(() => expect(listImages()[0]?.rect.height).toBeLessThan(320));
  });

  it("should have those of the game that is known now, also when the one before it is read later", async () => {
    const none: ITextureBundle = { sheets: [], sprites: [], buttons: [], problems: [] };
    const reads: Array<() => void> = [];
    const textures = vi.fn(async () => new Promise<ITextureBundle>((resolve) => {
      reads.push(() => resolve(none));
    }));

    TEST_SERVICE.current = { textures, keep: vi.fn(async () => null) } as unknown as IGameService;
    showHudPart(EHudPart.WEAPON, true);
    await vi.waitFor(() => expect(listImages()).toHaveLength(1), 15_000);

    const before = listImages();

    for (const count of [1, 2]) {
      useGameStore.getState().take({ ...TEST_REPORT });
      await vi.waitFor(() => expect(reads).toHaveLength(count));
    }

    reads[1]?.();
    await vi.waitFor(() => expect(listImages()).not.toBe(before));

    const now = listImages();

    reads[0]?.();
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(listImages()).toBe(now);
  });

  it("should leave the pictures alone once it is stopped", async () => {
    showHudPart(EHudPart.HEALTH, true);
    await vi.waitFor(() => expect(listImages()).toHaveLength(1), 15_000);
    stop();
    showAllHud(false);

    expect(listImages()).toHaveLength(1);
  });
});
