import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { ESettingsSection } from "../enums/settings-section.enum.ts";
import { settingsCommand } from "./settings.command.ts";



describe("the settings command", () => {
  it("should always be available", () => {
    expect(settingsCommand.isAvailable()).toBe(true);
  });

  it("should open the settings dialog, and be on while it is open", () => {
    expect(settingsCommand.isActive?.()).toBe(false);

    settingsCommand.run();

    expect(useDialogStore.getState().settings).toBe(true);
    expect(settingsCommand.isActive?.()).toBe(true);
  });

  it("should close the settings dialog when it is open", () => {
    settingsCommand.run();
    settingsCommand.run();

    expect(useDialogStore.getState().settings).toBe(false);
  });

  it("should open the dialog on the section it showed last", () => {
    useDialogStore.getState().openSettings(ESettingsSection.ABOUT);
    settingsCommand.run();
    settingsCommand.run();

    expect(useDialogStore.getState().section).toBe(ESettingsSection.ABOUT);
  });

  it("should run from a field, and not again and again while its shortcut is held", () => {
    expect(settingsCommand.whileTyping).toBe(true);
    expect(settingsCommand.repeats).toBe(false);
  });
});
