import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DEFAULT_VIEW_OPTIONS } from "../consts/view.const.ts";
import { toggleGuidesCommand } from "./toggle-guides.command.ts";



describe("the guides command", () => {
  it("should always be available", () => {
    expect(toggleGuidesCommand.isAvailable()).toBe(true);
  });

  it("should hide the guides when they show and show them when they are hidden, and keep it in the settings", () => {
    expect(toggleGuidesCommand.isActive?.()).toBe(DEFAULT_VIEW_OPTIONS.guides);

    toggleGuidesCommand.run();

    expect(toggleGuidesCommand.isActive?.()).toBe(!DEFAULT_VIEW_OPTIONS.guides);
    expect(useSettingsStore.getState().settings.view.guides).toBe(!DEFAULT_VIEW_OPTIONS.guides);

    toggleGuidesCommand.run();

    expect(useViewStore.getState().options.guides).toBe(DEFAULT_VIEW_OPTIONS.guides);
  });
});
