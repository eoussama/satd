import { EPlatform, findReserved, parseShortcut } from "@satd/keymap";
import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EHalf } from "../enums/half.enum.ts";
import { toggleSideCommand } from "./toggle-side.command.ts";



describe("the toggle side panel command", () => {
  it("should always be available", () => {
    expect(toggleSideCommand.isAvailable()).toBe(true);
  });

  it("should close the side panel, and open it again as it was shared", () => {
    useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS });

    expect(toggleSideCommand.isActive?.()).toBe(true);

    toggleSideCommand.run();

    expect(useSettingsStore.getState().settings.panels.side.collapsed).toBe(true);
    expect(toggleSideCommand.isActive?.()).toBe(false);

    toggleSideCommand.run();

    expect(useSettingsStore.getState().settings.panels.side.collapsed).toBe(false);
    expect(useSettingsStore.getState().settings.halves.collapsed).toBe(EHalf.LAYERS);
    expect(toggleSideCommand.isActive?.()).toBe(true);
  });

  it("should have a shortcut no browser and no system keeps for itself", () => {
    const [, shortcut] = parseShortcut(toggleSideCommand.shortcuts[0] ?? "");

    expect(shortcut).toEqual({ mod: true, alt: false, shift: false, key: "b" });
    expect(Object.values(EPlatform).map(platform => findReserved(shortcut!, platform))).toEqual([null, null]);
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(toggleSideCommand.whileTyping).toBe(true);
    expect(toggleSideCommand.repeats).toBe(false);
  });
});
