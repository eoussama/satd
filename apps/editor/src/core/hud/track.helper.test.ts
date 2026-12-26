import type { IHudImage } from "../types/hud.type.ts";

import { EHudPart } from "@satd/hud";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHudStore } from "../../state/hud.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { HUD_PART } from "../consts/part.const.ts";
import { showAllHud, showHudPart } from "./parts.helper.ts";
import { trackHud } from "./track.helper.ts";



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

  it("should leave the pictures alone once it is stopped", async () => {
    showHudPart(EHudPart.HEALTH, true);
    await vi.waitFor(() => expect(listImages()).toHaveLength(1), 15_000);
    stop();
    showAllHud(false);

    expect(listImages()).toHaveLength(1);
  });
});
