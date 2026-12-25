import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DEFAULT_VIEW_OPTIONS } from "../consts/view.const.ts";
import { toggleGridCommand } from "./toggle-grid.command.ts";



describe("the grid command", () => {
  it("should always be available", () => {
    expect(toggleGridCommand.isAvailable()).toBe(true);
  });

  it("should be on while the grid is shown", () => {
    expect(toggleGridCommand.isActive?.()).toBe(DEFAULT_VIEW_OPTIONS.grid);

    toggleGridCommand.run();

    expect(toggleGridCommand.isActive?.()).toBe(!DEFAULT_VIEW_OPTIONS.grid);
  });

  it("should toggle the grid and leave the other options alone", () => {
    toggleGridCommand.run();

    expect(useViewStore.getState().options).toEqual({ ...DEFAULT_VIEW_OPTIONS, grid: !DEFAULT_VIEW_OPTIONS.grid });

    toggleGridCommand.run();

    expect(useViewStore.getState().options).toEqual(DEFAULT_VIEW_OPTIONS);
  });

  it("should be kept in the settings, for the editor to open with", () => {
    toggleGridCommand.run();

    expect(useSettingsStore.getState().settings.view.grid).toBe(!DEFAULT_VIEW_OPTIONS.grid);
  });

  it("should leave its shortcut to a field, and not flicker while it is held", () => {
    expect(toggleGridCommand.whileTyping).toBe(false);
    expect(toggleGridCommand.repeats).toBe(false);
  });
});
