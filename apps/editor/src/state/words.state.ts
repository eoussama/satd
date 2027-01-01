import type { TNullable } from "@eoussama/core";

import type { IWordsState } from "../core/types/state/words-state.type.ts";
import type { IWordColors } from "../core/types/words.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the words that are selected in a text, on the canvas or in the properties, and can be given a color. It starts with none.
 */
export const useWordsStore = create<IWordsState>((set, get) => ({

  /**
   * @description
   * What the row of dots on the canvas shows, or null while no words are selected there
   */
  colors: null,

  /**
   * @description
   * Have the row on the canvas show something else
   *
   * @param colors - What it shows, or null for no row
   */
  show(colors: TNullable<IWordColors>): void {
    const { colors: shown } = get();
    const isSame = colors === null || shown === null ? colors === shown : Object.entries(colors).every(([key, value]) => shown[key as keyof IWordColors] === value);

    if (!isSame) {
      set({ colors });
    }
  },

  /**
   * @description
   * Takes the keys to the row of dots of the words that are selected, or null while none are
   */
  goTo: null,

  /**
   * @description
   * Offer the way to the row of dots of some words that are selected, in place of any other
   *
   * @param goTo - Takes the keys there
   */
  offer(goTo: () => void): void {
    set({ goTo });
  },

  /**
   * @description
   * Take back a way that was offered, unless another was offered since
   *
   * @param goTo - What was offered
   */
  retract(goTo: () => void): void {
    if (get().goTo === goTo) {
      set({ goTo: null });
    }
  },
}));
