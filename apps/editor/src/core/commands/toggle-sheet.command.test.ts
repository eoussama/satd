import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { toggleSheetCommand } from "./toggle-sheet.command.ts";



/**
 * @description
 * Read which panels are collapsed
 *
 * @returns Whether each is
 */
function collapsed(): Record<string, boolean> {
  return Object.fromEntries(Object.entries(useSettingsStore.getState().settings.panels).map(([panel, { collapsed }]) => [panel, collapsed]));
}

describe("the toggle text panel command", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1440);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should open the panel, which starts closed, and close it again", () => {
    expect(toggleSheetCommand.isActive?.()).toBe(false);

    toggleSheetCommand.run();

    expect(collapsed()).toEqual({ layers: false, sheet: false, properties: false });
    expect(toggleSheetCommand.isActive?.()).toBe(true);

    toggleSheetCommand.run();

    expect(collapsed()).toEqual({ layers: false, sheet: true, properties: false });
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(toggleSheetCommand.whileTyping).toBe(true);
    expect(toggleSheetCommand.repeats).toBe(false);
  });
});
