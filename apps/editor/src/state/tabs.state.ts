import type { TNullable } from "@eoussama/core";

import type { ITabsState } from "../core/types/state/tabs-state.type.ts";
import type { IClosedTab, ITab } from "../core/types/tab.type.ts";

import { create } from "zustand";
import { DEFAULT_DOCUMENT_NAME } from "../core/consts/document.const.ts";
import { CLOSED_TABS_KEPT } from "../core/consts/tab.const.ts";
import { useProjectStore } from "./project.state.ts";



/**
 * @description
 * State management store for the projects that are open in this window, each on a tab of its own.
 * It starts with the one the editor starts with, and with none that was closed.
 */
export const useTabsStore = create<ITabsState>((set, get) => ({

  /**
   * @description
   * The projects that are open, from the first tab to the last
   */
  tabs: [{ id: useProjectStore.getState().id, name: DEFAULT_DOCUMENT_NAME, work: null, isBehind: false, isAway: false, isNew: true, isPinned: false }],

  /**
   * @description
   * The tabs that were closed and can be opened again
   */
  closed: [],

  /**
   * @description
   * The id of the project that is being read to be gone to
   */
  going: null,

  /**
   * @description
   * Whether the name of the project that is on is a field in the strip of tabs
   */
  renaming: false,

  /**
   * @description
   * Take the tabs there are from now on
   *
   * @param tabs - The tabs, from the first to the last
   */
  arrange(tabs: ReadonlyArray<ITab>): void {
    set({ tabs });
  },

  /**
   * @description
   * Take something else of a tab
   *
   * @param id - The id of its project
   * @param change - What of it changes
   */
  change(id: string, change: Partial<Omit<ITab, "id">>): void {
    const { tabs } = get();

    if (tabs.some(tab => tab.id === id)) {
      set({ tabs: tabs.map(tab => tab.id === id ? { ...tab, ...change } : tab) });
    }
  },

  /**
   * @description
   * Take the tabs that can be opened again from now on
   *
   * @param closed - The tabs, the one closed last at the end
   */
  shelve(closed: ReadonlyArray<IClosedTab>): void {
    set({ closed: closed.slice(-CLOSED_TABS_KEPT) });
  },

  /**
   * @description
   * Take which project is being read to be gone to
   *
   * @param id - Its id, or null once none is
   */
  go(id: TNullable<string>): void {
    if (id !== get().going) {
      set({ going: id });
    }
  },

  /**
   * @description
   * Turn the name of the project that is on into a field in the strip of tabs, or close the field
   *
   * @param renaming - Whether it is a field from now on
   */
  rename(renaming: boolean): void {
    if (renaming !== get().renaming) {
      set({ renaming });
    }
  },
}));
