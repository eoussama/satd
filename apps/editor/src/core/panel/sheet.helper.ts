import type { TSheetTab } from "../enums/sheet-tab.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { ESheetTab } from "../enums/sheet-tab.enum.ts";
import { keepFitted } from "../view/fitted.helper.ts";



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
 * Close the panel of the text when it is open, and open it when it is closed, on the tab it was left on
 */
export function toggleSheet(): void {
  // The panel is as wide as half of a screen that is fitted to the stage.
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
