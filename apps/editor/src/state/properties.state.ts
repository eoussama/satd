import type { TAsk } from "../core/enums/ask.enum.ts";
import type { IPropertiesState } from "../core/types/state/properties-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the properties panel.
 * It starts with nothing asked of it.
 */
export const usePropertiesStore = create<IPropertiesState>(set => ({

  /**
   * @description
   * What the panel was asked for and has not come up with yet, or null while there is nothing
   */
  asked: null,

  /**
   * @description
   * How many times the panel was asked for something, which tells one time from another
   */
  count: 0,

  /**
   * @description
   * Ask the panel for a way to change what a TextDraw shows
   *
   * @param what - What is asked for
   */
  ask(what: TAsk): void {
    set(state => ({ asked: what, count: state.count + 1 }));
  },

  /**
   * @description
   * Take note that what was asked for is there
   */
  answer(): void {
    set({ asked: null });
  },
}));
