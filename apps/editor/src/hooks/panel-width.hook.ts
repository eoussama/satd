import type { TPanel } from "../core/enums/panel.enum.ts";

import { useSyncExternalStore } from "react";
import { fitPanels } from "../core/panel/panel.helper.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Listen for what how wide the panels show depends on: how they were left, and how wide the window is
 *
 * @param listener - Called when either changes
 * @returns Stops the listening
 */
function subscribe(listener: () => void): () => void {
  const unsubscribe = useSettingsStore.subscribe(listener);

  window.addEventListener("resize", listener);

  return () => {
    unsubscribe();
    window.removeEventListener("resize", listener);
  };
}

/**
 * @description
 * Read how wide a panel shows, and keep it up to date
 *
 * @param panel - The panel
 * @returns Its width, in CSS pixels
 */
export function usePanelWidth(panel: TPanel): number {
  return useSyncExternalStore(subscribe, () => fitPanels(useSettingsStore.getState().settings, window.innerWidth)[panel]);
}
