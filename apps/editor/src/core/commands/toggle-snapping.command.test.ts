import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DEFAULT_VIEW_OPTIONS } from "../consts/view.const.ts";
import { toggleSnappingCommand } from "./toggle-snapping.command.ts";



describe("the snapping command", () => {
  it("should always be available", () => {
    expect(toggleSnappingCommand.isAvailable()).toBe(true);
  });

  it("should be on while snapping is on", () => {
    expect(toggleSnappingCommand.isActive?.()).toBe(DEFAULT_VIEW_OPTIONS.snapping);

    toggleSnappingCommand.run();

    expect(toggleSnappingCommand.isActive?.()).toBe(!DEFAULT_VIEW_OPTIONS.snapping);
  });

  it("should toggle snapping and leave the other options alone", () => {
    toggleSnappingCommand.run();

    expect(useViewStore.getState().options).toEqual({ ...DEFAULT_VIEW_OPTIONS, snapping: !DEFAULT_VIEW_OPTIONS.snapping });

    toggleSnappingCommand.run();

    expect(useViewStore.getState().options).toEqual(DEFAULT_VIEW_OPTIONS);
  });

  it("should be kept in the settings, for the editor to open with", () => {
    toggleSnappingCommand.run();

    expect(useSettingsStore.getState().settings.view.snapping).toBe(!DEFAULT_VIEW_OPTIONS.snapping);
  });

  it("should leave its shortcut to a field, and not flicker while it is held", () => {
    expect(toggleSnappingCommand.whileTyping).toBe(false);
    expect(toggleSnappingCommand.repeats).toBe(false);
  });
});
