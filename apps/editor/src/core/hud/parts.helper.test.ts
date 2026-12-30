import { EHudPart } from "@satd/hud";
import { describe, expect, it } from "vitest";
import { useSettingsStore } from "../../state/settings.state.ts";
import { DEFAULT_SETTINGS } from "../consts/settings.const.ts";
import { isAllHudShown, isAnyHudShown, isHudShown, showAllHud, showHud, showHudPart } from "./parts.helper.ts";



describe("what shows of the HUD", () => {
  it("should be a part that is turned on, and the others as they were", () => {
    showHudPart(EHudPart.MAP, true);
    showHudPart(EHudPart.CHAT, true);
    showHudPart(EHudPart.MAP, false);

    expect(useSettingsStore.getState().settings.hud).toEqual({ ...DEFAULT_SETTINGS.hud, parts: { ...DEFAULT_SETTINGS.hud.parts, chat: true } });
  });

  it("should tell whether any of it shows, and whether all of it does", () => {
    const read = (): ReadonlyArray<boolean> => [isAnyHudShown, isAllHudShown].map(check => check(useSettingsStore.getState().settings.hud));

    expect(read()).toEqual([false, false]);
    showHudPart(EHudPart.MONEY, true);
    expect(read()).toEqual([true, false]);
    showAllHud(true);
    expect(read()).toEqual([true, true]);
    showAllHud(false);
    expect(read()).toEqual([false, false]);
  });

  it("should come and go as a whole apart from the chat, with what of it showed before", () => {
    const read = (): Array<string> => Object.entries(useSettingsStore.getState().settings.hud.parts).filter(([, isShown]) => isShown).map(([part]) => part).sort();
    const isShown = (): boolean => isHudShown(useSettingsStore.getState().settings.hud);

    showHudPart(EHudPart.CHAT, true);

    expect(isShown()).toBe(false);

    // All of it shows where nothing of it did before.
    showHud(true);

    expect(isShown()).toBe(true);
    expect(read()).toEqual(Object.values(EHudPart).sort());

    showAllHud(false);
    showHudPart(EHudPart.MAP, true);
    showHudPart(EHudPart.MONEY, true);
    showHud(true);

    expect(read()).toEqual(["map", "money"]);

    showHud(false);

    expect(read()).toEqual([]);

    showHudPart(EHudPart.CHAT, true);
    showHud(true);

    expect(read()).toEqual(["chat", "map", "money"]);
  });
});
