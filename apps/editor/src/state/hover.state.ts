import type { TNullable } from "@eoussama/core";

import type { IHoverState } from "../core/types/state/hover-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the TextDraw the pointer is over, on the canvas or in the list of layers.
 * It starts with the pointer over none.
 */
export const useHoverStore = create<IHoverState>((set, get) => ({

  /**
   * @description
   * The id of the TextDraw the pointer is over, or null while it is over none
   */
  id: null,

  /**
   * @description
   * Take the TextDraw the pointer is over
   *
   * @param id - The id of the TextDraw, or null when the pointer is over none
   */
  hover(id: TNullable<string>): void {
    if (id !== get().id) {
      set({ id });
    }
  },
}));
