import { describe, expect, it } from "vitest";

import { useGameStore } from "../../state/game.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { toggleOutlineCommand } from "./toggle-outline.command.ts";



describe("the outline view command", () => {
  it("should not be available while nothing is known of the game, when the outline view is all there is", () => {
    expect(toggleOutlineCommand.isAvailable()).toBe(false);
    expect(toggleOutlineCommand.isActive?.()).toBe(true);
  });

  it("should not be available in a browser without WebGL2", () => {
    useGameStore.getState().take(TEST_REPORT);
    useViewStore.getState().setWebgl(false);

    expect(toggleOutlineCommand.isAvailable()).toBe(false);
    expect(toggleOutlineCommand.isActive?.()).toBe(true);
  });

  it("should be available once the game view can be shown, and off while it is", () => {
    useGameStore.getState().take(TEST_REPORT);

    expect(toggleOutlineCommand.isAvailable()).toBe(true);
    expect(toggleOutlineCommand.isActive?.()).toBe(false);
  });

  it("should switch to the outline view and back", () => {
    useGameStore.getState().take(TEST_REPORT);
    toggleOutlineCommand.run();

    expect(toggleOutlineCommand.isActive?.()).toBe(true);
    expect(toggleOutlineCommand.isAvailable()).toBe(true);

    toggleOutlineCommand.run();

    expect(toggleOutlineCommand.isActive?.()).toBe(false);
  });

  it("should be kept in the settings, for the editor to open with", () => {
    useGameStore.getState().take(TEST_REPORT);
    toggleOutlineCommand.run();

    expect(useSettingsStore.getState().settings.view.outline).toBe(true);
  });

  it("should leave its shortcut to a field, and not flicker while it is held", () => {
    expect(toggleOutlineCommand.shortcuts).toEqual(["shift+o"]);
    expect(toggleOutlineCommand.whileTyping).toBe(false);
    expect(toggleOutlineCommand.repeats).toBe(false);
  });
});
