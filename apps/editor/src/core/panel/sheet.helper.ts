import type { TSheetTab } from "../enums/sheet-tab.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { fitView, isSameCamera } from "../view/camera.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";



/**
 * @description
 * Check if a tab of the panel of the text shows: the panel is open, and on that tab
 *
 * @param settings - The settings, which tell how the panel was left
 * @param tab - The tab
 * @returns True if it shows, false while the panel is closed or shows another
 */
export function isSheetShown(settings: ISettings, tab: TSheetTab): boolean {
  return !settings.panels[EPanel.SHEET].collapsed && settings.editor.sheetTab === tab;
}

/**
 * @description
 * Keep the game's screen whole in view as the panel takes room from the stage or gives it back, when all of it was in view:
 * the panel is as wide as half of a screen that is fitted to the stage. A view the user moved stays where it is.
 * The stage is as wide as it was where the panel takes the place of another, and what makes it change later is none of the panel's.
 */
function keepFitted(): void {
  const { camera, options, screen, stage } = useViewStore.getState();

  if (stage.width > 0 && stage.height > 0 && isSameCamera(camera, fitView(getScreenRect(screen), stage, options))) {
    const stop = useViewStore.subscribe((state, before) => {
      if (state.stage === stage) {
        return;
      }

      stop();

      if (before.camera === camera) {
        state.fitScreen();
      }
    });

    // The stage is told its size in the frame the panel shows in.
    requestAnimationFrame(() => requestAnimationFrame(stop));
  }
}

/**
 * @description
 * Close the panel of the text when it is open, and open it when it is closed, on the tab it was left on
 */
export function toggleSheet(): void {
  keepFitted();
  useSettingsStore.getState().togglePanel(EPanel.SHEET);
}

/**
 * @description
 * Show a tab of the panel of the text, which is opened when it is closed
 *
 * @param tab - The tab
 */
export function showSheet(tab: TSheetTab): void {
  const { setEditor, settings } = useSettingsStore.getState();

  setEditor({ sheetTab: tab });

  if (settings.panels[EPanel.SHEET].collapsed) {
    toggleSheet();
  }
}

/**
 * @description
 * Have the text take the keys, if it is what the panel shows now. The Pawn code is only read, and leaves them where they are.
 */
export function askSheetKeys(): void {
  if (isSheetShown(useSettingsStore.getState().settings, ESheetTab.TEXT)) {
    useSheetStore.getState().ask();
  }
}
