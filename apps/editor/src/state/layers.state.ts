import type { TNullable } from "@eoussama/core";

import type { TLayersTab } from "../core/enums/layers-tab.enum.ts";
import type { ILayerListPlace } from "../core/types/layer.type.ts";
import type { ILayersState } from "../core/types/state/layers-state.type.ts";

import { create } from "zustand";
import { ELayersTab } from "../core/enums/layers-tab.enum.ts";
import { withMembers } from "../core/utils/set.ts";



/**
 * @description
 * State management store for the layers panel.
 * It starts on the list of layers, with nothing searched for, every group closed, nothing being renamed and no row to count from.
 */
export const useLayersStore = create<ILayersState>((set, get) => ({

  /**
   * @description
   * The tab the panel shows
   */
  tab: ELayersTab.LAYERS,

  /**
   * @description
   * The key of the row whose name is a field in the list, or null while none is being renamed
   */
  renaming: null,

  /**
   * @description
   * The key of the row a range is stretched from with Shift, or null when there is none
   */
  anchor: null,

  /**
   * @description
   * The key of the row the arrow keys move from, or null when there is none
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
   * The ids of the groups that are open in the list of each project, by the id of the project
   */
  opened: new Map(),

  /**
   * @description
   * The ids of the groups that were closed while something in them was found
   */
  shut: new Set<string>(),

  /**
   * @description
   * Where the list of each project was left as it was last taken away, by the id of the project
   */
  places: new Map(),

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
   * Turn the name of a TextDraw or of a group into a field in the list, or close the field
   *
   * @param key - The key of its row, or null when the renaming is over
   */
  rename(key: TNullable<string>): void {
    if (key !== get().renaming) {
      set(key === null ? { renaming: null } : { renaming: key, tab: ELayersTab.LAYERS });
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

      set({ searches: new Map(text === "" ? others : [...others, [project, text]]), shut: new Set() });
    }
  },

  /**
   * @description
   * Open groups in the list of a project, or close them
   *
   * @param project - The id of the project
   * @param groups - The ids of the groups
   * @param isOpen - Whether they are to be open
   */
  setOpen(project: string, groups: ReadonlyArray<string>, isOpen: boolean): void {
    const { opened } = get();
    const own = opened.get(project) ?? new Set<string>();
    const next = withMembers(own, groups, isOpen);

    if (next !== own) {
      set({ opened: new Map([...opened, [project, next]]) });
    }
  },

  /**
   * @description
   * Close a group that is open for what is found in it, or open it again
   *
   * @param group - The id of the group
   * @param isShut - Whether it is to be closed
   */
  setShut(group: string, isShut: boolean): void {
    const shut = withMembers(get().shut, [group], isShut);

    if (shut !== get().shut) {
      set({ shut });
    }
  },

  /**
   * @description
   * Take note of where the list of a project is left
   *
   * @param project - The id of the project
   * @param place - Where it is scrolled to
   */
  leave(project: string, place: ILayerListPlace): void {
    set({ places: new Map([...get().places, [project, place]]) });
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
   * @param anchor - The key of the row a range is stretched from, or null
   * @param active - The key of the row the arrow keys move from, or null
   * @param roamed - What is selected, when the keyboard went to the active row without picking it
   */
  track(anchor: TNullable<string>, active: TNullable<string>, roamed: TNullable<ReadonlyArray<string>> = null): void {
    if (anchor !== get().anchor || active !== get().active || roamed !== get().roamed) {
      set({ anchor, active, roamed });
    }
  },
}));
