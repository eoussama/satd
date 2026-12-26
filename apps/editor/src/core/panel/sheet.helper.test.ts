import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { fitView, isSameCamera } from "../view/camera.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";
import { askSheetKeys, isSheetShown, showSheet, toggleSheet } from "./sheet.helper.ts";



/**
 * @description
 * Read which tab of the panel shows
 *
 * @returns The tabs that do, none while the panel is closed
 */
function shown(): Array<string> {
  return Object.values(ESheetTab).filter(tab => isSheetShown(useSettingsStore.getState().settings, tab));
}

describe("the panel of the text", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1440);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should open on the text, and on the tab it was left on from then on", () => {
    expect(shown()).toEqual([]);

    toggleSheet();

    expect(shown()).toEqual(["text"]);

    showSheet(ESheetTab.PAWN);

    expect(shown()).toEqual(["pawn"]);

    toggleSheet();

    expect(shown()).toEqual([]);

    toggleSheet();

    expect(shown()).toEqual(["pawn"]);
  });

  it("should be opened by a tab that is asked for while it is closed", () => {
    showSheet(ESheetTab.PAWN);

    expect(shown()).toEqual(["pawn"]);
  });

  it("should keep a view that shows the whole screen so as the stage changes, and leave one the user moved", () => {
    const { panBy, resizeStage } = useViewStore.getState();
    const isWhole = (): boolean => {
      const { camera, options, screen, stage } = useViewStore.getState();

      return isSameCamera(camera, fitView(getScreenRect(screen), stage, options));
    };

    resizeStage({ x: 264, y: 40, width: 900, height: 800 });
    showSheet(ESheetTab.PAWN);
    resizeStage({ x: 644, y: 40, width: 520, height: 800 });

    expect(isWhole()).toBe(true);

    panBy({ x: 5, y: 0 });
    toggleSheet();
    resizeStage({ x: 264, y: 40, width: 900, height: 800 });

    expect(isWhole()).toBe(false);
  });

  it("should leave the view alone when the stage changes for something else later", () => {
    const { resizeStage } = useViewStore.getState();

    vi.useFakeTimers();
    resizeStage({ x: 264, y: 40, width: 900, height: 800 });
    toggleSheet();
    vi.advanceTimersByTime(100);
    vi.useRealTimers();

    const { camera } = useViewStore.getState();

    resizeStage({ x: 264, y: 40, width: 700, height: 800 });

    expect(useViewStore.getState().camera).toEqual(camera);
  });

  it("should have the text take the keys while it is what shows, and the code leave them where they are", () => {
    askSheetKeys();

    expect(useSheetStore.getState().asked).toBeNull();

    showSheet(ESheetTab.PAWN);
    askSheetKeys();

    expect(useSheetStore.getState().asked).toBeNull();

    showSheet(ESheetTab.TEXT);
    askSheetKeys();

    expect(useSheetStore.getState().asked).toBe("");
  });
});
