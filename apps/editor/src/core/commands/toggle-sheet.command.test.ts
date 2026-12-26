import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { fitView, isSameCamera } from "../view/camera.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";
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

  it("should keep a view that shows the whole screen so as the stage changes, and leave one the user moved", () => {
    const { panBy, resizeStage } = useViewStore.getState();
    const isWhole = (): boolean => {
      const { camera, options, screen, stage } = useViewStore.getState();

      return isSameCamera(camera, fitView(getScreenRect(screen), stage, options));
    };

    resizeStage({ x: 264, y: 40, width: 900, height: 800 });
    toggleSheetCommand.run();
    resizeStage({ x: 644, y: 40, width: 520, height: 800 });

    expect(isWhole()).toBe(true);

    panBy({ x: 5, y: 0 });
    toggleSheetCommand.run();
    resizeStage({ x: 264, y: 40, width: 900, height: 800 });

    expect(isWhole()).toBe(false);
  });

  it("should leave the view alone when the stage changes for something else later", () => {
    const { resizeStage } = useViewStore.getState();

    vi.useFakeTimers();
    resizeStage({ x: 264, y: 40, width: 900, height: 800 });
    toggleSheetCommand.run();
    vi.advanceTimersByTime(100);
    vi.useRealTimers();

    const { camera } = useViewStore.getState();

    resizeStage({ x: 264, y: 40, width: 700, height: 800 });

    expect(useViewStore.getState().camera).toEqual(camera);
  });

  it("should run while the user types in a field, and not flicker while its shortcut is held", () => {
    expect(toggleSheetCommand.whileTyping).toBe(true);
    expect(toggleSheetCommand.repeats).toBe(false);
  });
});
