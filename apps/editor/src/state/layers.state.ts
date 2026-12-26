import type { TNullable } from "@eoussama/core";

import type { TLayersTab } from "../core/enums/layers-tab.enum.ts";
import type { ILayersState } from "../core/types/state/layers-state.type.ts";

import { create } from "zustand";
import { ELayersTab } from "../core/enums/layers-tab.enum.ts";



/**
 * @description
 * State management store for the layers panel.
 * It starts on the list of layers, with nothing searched for, no TextDraw being renamed and no row to count from.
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
   * What was selected when the keyboard went to the active row without picking it, or null when that row was picked
   */
  roamed: null,

  /**
   * @description
   * What is searched for in the list of each project, by the id of the project
   */
  searches: new Map(),

  /**
   * @description
   * Whether the field of the search was asked for from elsewhere, and did not take the keys yet
   */
  sought: false,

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
   * Search the list of a project, or show all of it again
   *
   * @param project - The id of the project
   * @param text - What is searched for, or nothing to show all of the list
   */
  search(project: string, text: string): void {
    const { searches } = get();

    if (text !== (searches.get(project) ?? "")) {
      const others = [...searches].filter(([id]) => id !== project);

      set({ searches: new Map(text === "" ? others : [...others, [project, text]]) });
    }
  },

  /**
   * @description
   * Ask for the field of the search to be typed in, on the tab of the list
   */
  seek(): void {
    set({ sought: true, tab: ELayersTab.LAYERS });
  },

  /**
   * @description
   * Take note that the field of the search has the keys
   */
  answer(): void {
    if (get().sought) {
      set({ sought: false });
    }
  },

  /**
   * @description
   * Take the rows the keyboard and Shift count from
   *
   * @param anchor - The id of the row a range is stretched from, or null
   * @param active - The id of the row the arrow keys move from, or null
   * @param roamed - What is selected, when the keyboard went to the active row without picking it
   */
  track(anchor: TNullable<string>, active: TNullable<string>, roamed: TNullable<ReadonlyArray<string>> = null): void {
    if (anchor !== get().anchor || active !== get().active || roamed !== get().roamed) {
      set({ anchor, active, roamed });
    }
  },
}));
