import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DEFAULT_VIEW_OPTIONS } from "../consts/view.const.ts";
import { toggleRulersCommand } from "./toggle-rulers.command.ts";



describe("the rulers command", () => {
  it("should always be available", () => {
    expect(toggleRulersCommand.isAvailable()).toBe(true);
  });

  it("should be on while the rulers are shown", () => {
    expect(toggleRulersCommand.isActive?.()).toBe(DEFAULT_VIEW_OPTIONS.rulers);

    toggleRulersCommand.run();

    expect(toggleRulersCommand.isActive?.()).toBe(!DEFAULT_VIEW_OPTIONS.rulers);
  });

  it("should toggle the rulers and leave the other options alone", () => {
    toggleRulersCommand.run();

    expect(useViewStore.getState().options).toEqual({ ...DEFAULT_VIEW_OPTIONS, rulers: !DEFAULT_VIEW_OPTIONS.rulers });

    toggleRulersCommand.run();

    expect(useViewStore.getState().options).toEqual(DEFAULT_VIEW_OPTIONS);
  });

  it("should be kept in the settings, for the editor to open with", () => {
    toggleRulersCommand.run();

    expect(useSettingsStore.getState().settings.view.rulers).toBe(!DEFAULT_VIEW_OPTIONS.rulers);
  });

  it("should leave its shortcut to a field, and not flicker while it is held", () => {
    expect(toggleRulersCommand.whileTyping).toBe(false);
    expect(toggleRulersCommand.repeats).toBe(false);
  });
});
