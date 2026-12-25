import type { TNullable } from "@eoussama/core";

import type { TLayersTab } from "../core/enums/layers-tab.enum.ts";
import type { ILayersState } from "../core/types/state/layers-state.type.ts";

import { create } from "zustand";
import { ELayersTab } from "../core/enums/layers-tab.enum.ts";



/**
 * @description
 * State management store for the layers panel.
 * It starts on the list of layers, with no TextDraw being renamed and no row to count from.
 */
export const useLayersStore = create<ILayersState>((set, get) => ({

  /**
   * @description
   * The tab the panel shows
   */
  tab: ELayersTab.LAYERS,

  /**
   * @description
   * The id of the TextDraw whose name is a field in the list, or null while none is being renamed
   */
  renaming: null,

  /**
   * @description
   * The id of the row a range is stretched from with Shift, or null when there is none
   */
  anchor: null,

  /**
   * @description
   * The id of the row the arrow keys move from, or null when there is none
   */
  active: null,

  /**
   * @description
   * Show a tab of the panel
   *
   * @param tab - The tab to show
   */
  showTab(tab: TLayersTab): void {
    if (tab !== get().tab) {
      set({ tab });
    }
  },

  /**
   * @description
   * Turn the name of a TextDraw into a field in the list, or close the field
   *
   * @param id - The id of the TextDraw to rename, or null when the renaming is over
   */
  rename(id: TNullable<string>): void {
    if (id !== get().renaming) {
      set(id === null ? { renaming: null } : { renaming: id, tab: ELayersTab.LAYERS });
    }
  },

  /**
   * @description
   * Take the rows the keyboard and Shift count from
   *
   * @param anchor - The id of the row a range is stretched from, or null
   * @param active - The id of the row the arrow keys move from, or null
   */
  track(anchor: TNullable<string>, active: TNullable<string>): void {
    if (anchor !== get().anchor || active !== get().active) {
      set({ anchor, active });
    }
  },
}));
