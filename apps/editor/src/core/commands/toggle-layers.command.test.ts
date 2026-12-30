import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { isHalfShown } from "../panel/half.helper.ts";
import { toggleLayersCommand } from "./toggle-layers.command.ts";



describe("the toggle layers panel command", () => {
  it("should always be available", () => {
    expect(toggleLayersCommand.isAvailable()).toBe(true);
  });

  it("should be on while the layers show", () => {
    expect(toggleLayersCommand.isActive?.()).toBe(true);

    useSettingsStore.getState().togglePanel(EPanel.SIDE);

    expect(toggleLayersCommand.isActive?.()).toBe(false);
  });

  it("should collapse the layers, and open them again", () => {
    toggleLayersCommand.run();

    expect(useSettingsStore.getState().settings.halves.collapsed).toBe(EHalf.LAYERS);
    expect(toggleLayersCommand.isActive?.()).toBe(false);

    toggleLayersCommand.run();

    expect(useSettingsStore.getState().settings.halves.collapsed).toBeNull();
    expect(toggleLayersCommand.isActive?.()).toBe(true);
  });

  it("should leave the properties showing, which are opened for it when they are collapsed", () => {
    useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES });
    toggleLayersCommand.run();

    expect(isHalfShown(EHalf.PROPERTIES)).toBe(true);
    expect(isHalfShown(EHalf.LAYERS)).toBe(false);
  });

  it("should open the side panel for the layers when that is closed", () => {
    useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS });
    useSettingsStore.getState().togglePanel(EPanel.SIDE);
    toggleLayersCommand.run();

    expect(isHalfShown(EHalf.LAYERS)).toBe(true);
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(toggleLayersCommand.whileTyping).toBe(true);
    expect(toggleLayersCommand.repeats).toBe(false);
  });
});
