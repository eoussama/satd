import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { togglePawnCommand } from "./toggle-pawn.command.ts";
import { toggleSheetCommand } from "./toggle-sheet.command.ts";



/**
 * @description
 * Read how the panel of the text was left
 *
 * @returns Whether it is open, and what it shows
 */
function panel(): { readonly open: boolean; readonly tab: string } {
  const { editor, panels } = useSettingsStore.getState().settings;

  return { open: !panels.sheet.collapsed, tab: editor.sheetTab };
}

describe("the toggle Pawn code command", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1440);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should open the panel on the code, and close it again", () => {
    expect(togglePawnCommand.isActive?.()).toBe(false);

    togglePawnCommand.run();

    expect(panel()).toEqual({ open: true, tab: ESheetTab.PAWN });
    expect(togglePawnCommand.isActive?.()).toBe(true);

    togglePawnCommand.run();

    expect(panel()).toEqual({ open: false, tab: ESheetTab.PAWN });
    expect(togglePawnCommand.isActive?.()).toBe(false);
  });

  it("should show the code in the place of the text, with the panel open as it was", () => {
    toggleSheetCommand.run();

    expect(panel()).toEqual({ open: true, tab: ESheetTab.TEXT });

    togglePawnCommand.run();

    expect(panel()).toEqual({ open: true, tab: ESheetTab.PAWN });
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(togglePawnCommand.whileTyping).toBe(true);
    expect(togglePawnCommand.repeats).toBe(false);
  });
});
