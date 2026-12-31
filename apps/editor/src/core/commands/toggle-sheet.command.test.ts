import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { togglePawnCommand } from "./toggle-pawn.command.ts";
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

    expect(collapsed()).toEqual({ sheet: false, side: false });
    expect(toggleSheetCommand.isActive?.()).toBe(true);

    toggleSheetCommand.run();

    expect(collapsed()).toEqual({ sheet: true, side: false });
  });

  it("should show the text where the panel shows the Pawn code, or was left on it, and not close what it is not called", () => {
    const read = (): ReadonlyArray<boolean | string> => [collapsed().sheet!, useSettingsStore.getState().settings.editor.sheetTab];

    togglePawnCommand.run();

    expect(toggleSheetCommand.isActive?.()).toBe(false);

    toggleSheetCommand.run();

    expect(read()).toEqual([false, ESheetTab.TEXT]);
    expect(toggleSheetCommand.isActive?.()).toBe(true);

    togglePawnCommand.run();
    togglePawnCommand.run();

    expect(read()).toEqual([true, ESheetTab.PAWN]);

    toggleSheetCommand.run();

    expect(read()).toEqual([false, ESheetTab.TEXT]);
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(toggleSheetCommand.whileTyping).toBe(true);
    expect(toggleSheetCommand.repeats).toBe(false);
  });
});
