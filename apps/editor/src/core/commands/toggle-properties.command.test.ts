import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { togglePropertiesCommand } from "./toggle-properties.command.ts";



describe("the toggle properties panel command", () => {
  it("should always be available", () => {
    expect(togglePropertiesCommand.isAvailable()).toBe(true);
  });

  it("should be on while the properties panel is open", () => {
    expect(togglePropertiesCommand.isActive?.()).toBe(true);
  });

  it("should collapse the properties panel, and open it again", () => {
    togglePropertiesCommand.run();

    expect(useSettingsStore.getState().settings.panels.properties.collapsed).toBe(true);
    expect(togglePropertiesCommand.isActive?.()).toBe(false);

    togglePropertiesCommand.run();

    expect(useSettingsStore.getState().settings.panels.properties.collapsed).toBe(false);
    expect(togglePropertiesCommand.isActive?.()).toBe(true);
  });

  it("should leave the layers panel alone", () => {
    togglePropertiesCommand.run();

    expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(false);
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(togglePropertiesCommand.whileTyping).toBe(true);
    expect(togglePropertiesCommand.repeats).toBe(false);
  });
});
