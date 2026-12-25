import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { toggleLayersCommand } from "./toggle-layers.command.ts";



describe("the toggle layers panel command", () => {
  it("should always be available", () => {
    expect(toggleLayersCommand.isAvailable()).toBe(true);
  });

  it("should be on while the layers panel is open", () => {
    expect(toggleLayersCommand.isActive?.()).toBe(true);
  });

  it("should collapse the layers panel, and open it again", () => {
    toggleLayersCommand.run();

    expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(true);
    expect(toggleLayersCommand.isActive?.()).toBe(false);

    toggleLayersCommand.run();

    expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(false);
    expect(toggleLayersCommand.isActive?.()).toBe(true);
  });

  it("should leave the properties panel alone", () => {
    toggleLayersCommand.run();

    expect(useSettingsStore.getState().settings.panels.properties.collapsed).toBe(false);
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(toggleLayersCommand.whileTyping).toBe(true);
    expect(toggleLayersCommand.repeats).toBe(false);
  });
});
