import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { isHalfShown } from "../panel/half.helper.ts";
import { togglePropertiesCommand } from "./toggle-properties.command.ts";



describe("the toggle properties panel command", () => {
  it("should always be available", () => {
    expect(togglePropertiesCommand.isAvailable()).toBe(true);
  });

  it("should be on while the properties show", () => {
    expect(togglePropertiesCommand.isActive?.()).toBe(true);

    useSettingsStore.getState().togglePanel(EPanel.SIDE);

    expect(togglePropertiesCommand.isActive?.()).toBe(false);
  });

  it("should collapse the properties, and open them again", () => {
    togglePropertiesCommand.run();

    expect(useSettingsStore.getState().settings.halves.collapsed).toBe(EHalf.PROPERTIES);
    expect(togglePropertiesCommand.isActive?.()).toBe(false);

    togglePropertiesCommand.run();

    expect(useSettingsStore.getState().settings.halves.collapsed).toBeNull();
    expect(togglePropertiesCommand.isActive?.()).toBe(true);
  });

  it("should leave the layers showing, which are opened for it when they are collapsed", () => {
    useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS });
    togglePropertiesCommand.run();

    expect(isHalfShown(EHalf.LAYERS)).toBe(true);
    expect(isHalfShown(EHalf.PROPERTIES)).toBe(false);
  });

  it("should open the side panel for the properties when that is closed", () => {
    useSettingsStore.getState().setHalves({ collapsed: EHalf.PROPERTIES });
    useSettingsStore.getState().togglePanel(EPanel.SIDE);
    togglePropertiesCommand.run();

    expect(isHalfShown(EHalf.PROPERTIES)).toBe(true);
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(togglePropertiesCommand.whileTyping).toBe(true);
    expect(togglePropertiesCommand.repeats).toBe(false);
  });
});
