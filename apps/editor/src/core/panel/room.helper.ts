import type { TPanel } from "../enums/panel.enum.ts";
import type { ISettings } from "../types/settings.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { findCrowding } from "./panel.helper.ts";



/**
 * @description
 * Keep room for the stage beside the panel of the text, for as long as the editor shows. In a window that has none for the text
 * beside the others, the text takes the place of the layers, and of the properties too where that is not enough.
 * They come back once it closes, or the window has the room again. A panel that is opened beside the text where there is no room
 * for both takes the place of the text, for it was asked for last.
 *
 * @returns Stops keeping it
 */
export function watchRoom(): () => void {
  let displaced: ReadonlyArray<TPanel> = [];
  let isArranging = false;

  /**
   * @description
   * Toggle panels, without taking that for what the user asks for
   *
   * @param panels - The panels
   */
  const toggle = (panels: ReadonlyArray<TPanel>): void => {
    isArranging = true;
    panels.forEach(panel => useSettingsStore.getState().togglePanel(panel));
    isArranging = false;
  };

  /**
   * @description
   * Open the panels the text took the place of, those that are still closed and that there is room for
   */
  const giveBack = (): void => {
    for (const panel of displaced) {
      const { settings } = useSettingsStore.getState();
      const left = settings.panels[panel];
      const opened: ISettings = { ...settings, panels: { ...settings.panels, [panel]: { ...left, collapsed: false } } };

      if (settings.panels[EPanel.SHEET].collapsed || findCrowding(opened, window.innerWidth).length === 0) {
        displaced = displaced.filter(other => other !== panel);
        toggle(left.collapsed ? [panel] : []);
      }
    }
  };

  /**
   * @description
   * Make room for the text, or give back what it no longer needs
   *
   * @param isAsked - Whether another panel was just opened beside it, which is what the room is then for
   */
  const arrange = (isAsked: boolean): void => {
    const { settings } = useSettingsStore.getState();
    const crowding = settings.panels[EPanel.SHEET].collapsed ? [] : findCrowding(settings, window.innerWidth);

    if (crowding.length > 0 && !isAsked) {
      displaced = [...displaced, ...crowding];
      toggle(crowding);

      return;
    }

    if (crowding.length > 0) {
      toggle([EPanel.SHEET]);
    }

    giveBack();
  };

  const onResize = (): void => arrange(false);
  const unsubscribe = useSettingsStore.subscribe(({ settings: { panels } }, { settings: { panels: before } }) => {
    const toggled = Object.values(EPanel).filter(panel => panels[panel].collapsed !== before[panel].collapsed);

    if (!isArranging && toggled.length > 0) {
      arrange(toggled.some(panel => panel !== EPanel.SHEET && !panels[panel].collapsed));
    }
  });

  window.addEventListener("resize", onResize);
  onResize();

  return () => {
    unsubscribe();
    window.removeEventListener("resize", onResize);
  };
}
